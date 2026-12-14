package com.obddash

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.util.Log
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.util.Locale
import java.util.UUID

/**
 * Polaczenie z adapterem ELM327 (Vgate iCar2) przez klasyczny Bluetooth (SPP) - wprost z telefonu.
 * Kod z poprzedniej aplikacji (sprawdzony w Rio YB); wyniki trafiaja do [Hub] zamiast do plytki ESP32.
 */
@SuppressLint("MissingPermission") // uprawnienia sprawdzane w DeviceService/MainActivity
object ObdManager {

    private const val TAG = "ObdManager"
    private const val PREFS = "obd"
    private const val KEY_ADDR = "adapter_address"
    private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805f9b34fb")
    /** Nazwy, po ktorych rozpoznajemy sparowany adapter, gdy nie wybrano go recznie. */
    private val NAME_HINT = Regex("(?i)vgate|icar|v-?link|obd|elm")

    enum class State { STOPPED, NO_ADAPTER, CONNECTING, INIT, NO_ECU, RUNNING }

    private val _state = MutableStateFlow(State.STOPPED)
    val state: StateFlow<State> = _state.asStateFlow()

    /** Ostatnie wartosci (klucz jak w pakiecie "v;"), do podgladu w aplikacji. */
    private val _values = MutableStateFlow<Map<String, Double>>(emptyMap())
    val values: StateFlow<Map<String, Double>> = _values.asStateFlow()

    /** Wynik odczytu kodow; seq rosnie przy kazdym odczycie (StateFlow pomija rowne wartosci). */
    data class Dtc(val first: List<String>, val second: List<String>, val seq: Long)

    /** null = jeszcze nie czytano; first = zapisane, second = oczekujace. */
    private val _dtc = MutableStateFlow<Dtc?>(null)
    val dtc: StateFlow<Dtc?> = _dtc.asStateFlow()

    private lateinit var appContext: Context
    @Volatile private var thread: Thread? = null
    @Volatile private var running = false
    @Volatile private var socket: BluetoothSocket? = null
    @Volatile private var wantReadDtc = false
    @Volatile private var wantClearDtc = false
    val isRunning: Boolean get() = running

    private val adapter: BluetoothAdapter?
        get() = (appContext.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter

    fun init(context: Context) {
        if (!this::appContext.isInitialized) appContext = context.applicationContext
    }

    // ------------------------------------------------------------ wybor adaptera
    fun savedAddress(context: Context): String? =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_ADDR, null)

    fun saveAddress(context: Context, address: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY_ADDR, address).apply()
        if (running) restart() else start(context)
    }

    /** Sparowane urzadzenia z typem (OBD / inne) - do listy wyboru adaptera. */
    fun bondedWithKind(context: Context): List<Triple<String, String, String>> =
        bondedDevices(context).map { Triple(it.first, it.second, if (NAME_HINT.containsMatchIn(it.first)) "OBD" else "inne") }

    /** Sparowane (klasyczne) urzadzenia Bluetooth: nazwa -> adres. */
    fun bondedDevices(context: Context): List<Pair<String, String>> {
        init(context)
        return try {
            adapter?.bondedDevices.orEmpty()
                .filter { it.type != BluetoothDevice.DEVICE_TYPE_LE }
                .map { (it.name ?: it.address) to it.address }
                .sortedByDescending { NAME_HINT.containsMatchIn(it.first) }
        } catch (e: SecurityException) {
            emptyList()
        }
    }

    /** Adapter, z ktorym sie polaczymy: wybrany recznie albo rozpoznany po nazwie. */
    fun findAdapter(context: Context): BluetoothDevice? {
        init(context)
        val bonded = try { adapter?.bondedDevices.orEmpty() } catch (e: SecurityException) { emptySet() }
        savedAddress(context)?.let { a -> bonded.firstOrNull { it.address == a }?.let { return it } }
        return bonded.firstOrNull { NAME_HINT.containsMatchIn(it.name ?: "") }
    }

    // ------------------------------------------------------------- start / stop
    fun start(context: Context) {
        init(context)
        if (running) return
        running = true
        thread = Thread({ loop() }, "obd").apply { isDaemon = true; start() }
    }

    fun stop() {
        running = false
        closeSocket()
        thread?.interrupt()
        thread = null
        setState(State.STOPPED)
    }

    private fun restart() {
        if (!running) return
        stop()
        start(appContext)
    }

    fun requestReadDtc() { wantReadDtc = true }
    fun requestClearDtc() { wantClearDtc = true }


    // ------------------------------------------------------------- glowna petla
    private fun loop() {
        var backoff = 3000L
        while (running) {
            try {
                val dev = findAdapter(appContext)
                if (dev == null) {
                    setState(State.NO_ADAPTER)
                    sleep(5000)
                    continue
                }
                setState(State.CONNECTING)
                val s = connect(dev)
                socket = s
                setState(State.INIT)
                val io = Elm(s.inputStream, s.outputStream)
                initElm(io)
                backoff = 3000L
                poll(io)
            } catch (e: InterruptedException) {
                break
            } catch (e: Exception) {
                Log.w(TAG, "Polaczenie z adapterem przerwane: ${e.message}")
            } finally {
                closeSocket()
            }
            if (!running) break
            if (_state.value != State.NO_ECU) setState(State.CONNECTING)
            // stop() przerywa watek - wtedy konczymy petle zamiast wywalac aplikacje
            try { sleep(backoff) } catch (_: InterruptedException) { break }
            backoff = (backoff * 2).coerceAtMost(30_000L)
        }
        Log.i(TAG, "Watek OBD zakonczony")
    }

    private fun connect(dev: BluetoothDevice): BluetoothSocket {
        try { adapter?.cancelDiscovery() } catch (_: SecurityException) { }
        Log.i(TAG, "Lacze z ${dev.name} / ${dev.address}")
        val attempts = listOf<() -> BluetoothSocket>(
            { dev.createRfcommSocketToServiceRecord(SPP_UUID) },
            { dev.createInsecureRfcommSocketToServiceRecord(SPP_UUID) },
            // tanie adaptery czasem nie publikuja SPP w SDP - kanal 1 wprost
            {
                dev.javaClass.getMethod("createRfcommSocket", Int::class.javaPrimitiveType)
                    .invoke(dev, 1) as BluetoothSocket
            }
        )
        var last: Exception? = null
        for (make in attempts) {
            if (!running) throw InterruptedException()
            var s: BluetoothSocket? = null
            try {
                s = make()
                s.connect()
                return s
            } catch (e: Exception) {
                last = e
                try { s?.close() } catch (_: IOException) { }
            }
        }
        throw IOException("Nie mozna polaczyc: ${last?.message}")
    }

    private fun initElm(io: Elm) {
        io.cmd("ATZ", 3000)           // reset
        sleep(500)
        io.drain()
        for (c in listOf("ATE0", "ATL0", "ATS0", "ATH0", "ATAT1", "ATSP0")) io.cmd(c, 1500)
        // 0100: adapter szuka protokolu; bez zaplonu odpowie UNABLE TO CONNECT
        while (running) {
            val r = io.cmd("0100", 10_000)
            if (r.contains("4100")) break
            Log.i(TAG, "ECU nie odpowiada ($r) - zaplon wylaczony?")
            setState(State.NO_ECU)
            sleep(4000)
        }
        Log.i(TAG, "ELM327 gotowy")
    }

    /** PID -> klucz pakietu. Szybkie co cykl, wolne po jednym na cykl. */
    // MAP co cykl - plytka liczy z niego spalanie (silnik bez przeplywomierza)
    private val FAST = listOf("0C" to "rpm", "0D" to "spd", "0B" to "map")
    private val SLOW = listOf(
        "05" to "clt", "04" to "load", "11" to "thr", "0F" to "iat",
        "06" to "stft", "07" to "ltft", "0E" to "adv", "1F" to "run"
    )

    private fun poll(io: Elm) {
        setState(State.RUNNING)
        val vals = HashMap<String, Double>()
        val misses = HashMap<String, Int>()     // PID bez odpowiedzi -> pomijamy
        var slowIdx = 0
        var lastVolt = 0L
        var noEcu = 0
        while (running) {
            if (wantClearDtc) { wantClearDtc = false; clearDtc(io); wantReadDtc = true }
            if (wantReadDtc) { wantReadDtc = false; readDtc(io) }

            var gotAny = false
            val slow = SLOW.filter { (misses[it.first] ?: 0) < 3 }
            val batch = FAST + listOfNotNull(slow.getOrNull(slowIdx++ % slow.size.coerceAtLeast(1)))
            for ((pid, key) in batch) {
                val r = io.cmd("01$pid", 1500)
                val v = decode(pid, r)
                if (v != null) {
                    vals[key] = v; gotAny = true; misses[pid] = 0
                } else if (r.contains("NODATA")) {
                    misses[pid] = (misses[pid] ?: 0) + 1
                }
            }
            // napiecie mierzy sam adapter (dziala zawsze, bez PID 42)
            if (System.currentTimeMillis() - lastVolt > 2000) {
                lastVolt = System.currentTimeMillis()
                Regex("(\\d+\\.\\d)V").find(io.cmd("ATRV", 1000))?.let {
                    vals["vb"] = it.groupValues[1].toDouble()
                }
            }
            if (gotAny) {
                noEcu = 0
                if (_state.value != State.RUNNING) setState(State.RUNNING)
            } else if (++noEcu >= 5) {
                setState(State.NO_ECU)   // silnik zgaszony; ELM zostaje polaczony
            }
            _values.value = HashMap(vals)
            Hub.onValues(vals)
        }
    }


    /** Odpowiedz "41PPAABB..." -> wartosc w jednostkach fizycznych. */
    private fun decode(pid: String, resp: String): Double? {
        val i = resp.indexOf("41$pid")
        if (i < 0) return null
        val data = resp.substring(i + 4)
        fun b(n: Int): Int? = data.substring(n * 2).take(2).takeIf { it.length == 2 }?.toIntOrNull(16)
        val a = b(0) ?: return null
        return when (pid) {
            "0C" -> ((a * 256) + (b(1) ?: return null)) / 4.0
            "0D" -> a.toDouble()
            "05", "0F" -> a - 40.0
            "04", "11" -> a * 100.0 / 255.0
            "06", "07" -> (a - 128) * 100.0 / 128.0
            "0B" -> a.toDouble()
            "0E" -> a / 2.0 - 64.0
            "1F" -> (a * 256 + (b(1) ?: return null)).toDouble()
            else -> null
        }
    }

    // -------------------------------------------------------------- kody bledow
    private fun readDtc(io: Elm) {
        Hub.onDtcBusy()
        val stored = parseDtc(io.cmd("03", 5000, raw = true), "43")
        val pending = parseDtc(io.cmd("07", 5000, raw = true), "47")
        val res = Dtc(stored, pending, (_dtc.value?.seq ?: 0) + 1)
        Log.i(TAG, "Kody: $stored / oczekujace: $pending")
        _dtc.value = res
        Hub.onDtc(res)
    }

    private fun clearDtc(io: Elm) {
        val r = io.cmd("04", 5000)
        Log.i(TAG, "Kasowanie kodow: $r")
    }


    /**
     * Odpowiedz trybu 03/07. CAN (Rio YB): "43" + liczba kodow + pary bajtow;
     * dluzsze odpowiedzi przychodza w liniach "0:...", "1:..." poprzedzonych
     * dlugoscia ("00A"). Starsze protokoly: "43" + 3 pary bez licznika.
     */
    internal fun parseDtc(raw: String, mode: String): List<String> {
        val lines = raw.uppercase().split('\r', '\n').map { it.replace(" ", "").trim() }
            .filter { it.isNotEmpty() && it != ">" }
        var total = -1
        val sb = StringBuilder()
        for (l in lines) {
            when {
                Regex("^[0-9A-F]{3}$").matches(l) -> total = l.toInt(16)
                Regex("^[0-9A-F]:[0-9A-F]+$").matches(l) -> sb.append(l.substringAfter(':'))
                Regex("^[0-9A-F]+$").matches(l) -> sb.append(l)
            }
        }
        var hex = sb.toString()
        if (total > 0 && hex.length > total * 2) hex = hex.substring(0, total * 2)
        val out = LinkedHashSet<String>()
        var i = hex.indexOf(mode)
        while (i >= 0 && i % 2 == 0) {
            var p = i + 2
            val count = hex.substring(p).take(2).toIntOrNull(16)
            val canStyle = count != null && hex.length >= p + 2 + count * 4 && count <= 50
            if (canStyle) {
                p += 2
                repeat(count!!) {
                    decodeDtc(hex.substring(p, p + 4))?.let(out::add); p += 4
                }
            } else {
                repeat(3) {
                    if (hex.length >= p + 4) { decodeDtc(hex.substring(p, p + 4))?.let(out::add); p += 4 }
                }
            }
            i = hex.indexOf(mode, p).let { if (it >= 0 && it % 2 != 0) -1 else it }
        }
        return out.toList()
    }

    private fun decodeDtc(h: String): String? {
        val v = h.toIntOrNull(16) ?: return null
        if (v == 0) return null
        val letter = "PCBU"[(v shr 14) and 3]
        return letter + ((v shr 12) and 3).toString() + String.format("%03X", v and 0xFFF)
    }

    // ----------------------------------------------------------------- pomocnicze
    private fun setState(s: State) {
        if (_state.value == s) return
        _state.value = s
        if (s != State.RUNNING) _values.value = emptyMap()
        Hub.onState(s)
    }

    private fun closeSocket() {
        try { socket?.close() } catch (_: IOException) { }
        socket = null
    }

    private fun sleep(ms: Long) = Thread.sleep(ms)

    /** Prosty dialog z ELM327: polecenie + "\r", odpowiedz do znaku zachety '>'. */
    private class Elm(private val inp: InputStream, private val out: OutputStream) {
        fun drain() { while (inp.available() > 0) inp.read() }

        /** Zwraca odpowiedz bez spacji/zachety (raw = z podzialem na linie). */
        fun cmd(c: String, timeoutMs: Long, raw: Boolean = false): String {
            drain()
            out.write((c + "\r").toByteArray(Charsets.US_ASCII))
            out.flush()
            val sb = StringBuilder()
            val end = System.currentTimeMillis() + timeoutMs
            while (System.currentTimeMillis() < end) {
                if (inp.available() > 0) {
                    val ch = inp.read()
                    if (ch < 0) throw IOException("Strumien zamkniety")
                    if (ch == '>'.code) break
                    sb.append(ch.toChar())
                } else Thread.sleep(5)
            }
            val s = sb.toString().replace("SEARCHING...", "").uppercase(Locale.US)
            return if (raw) s else s.replace(" ", "").replace("\r", "").replace("\n", "")
        }
    }
}

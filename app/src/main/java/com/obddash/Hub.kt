package com.obddash

import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.webkit.WebView
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.math.abs

/**
 * Wspolny stan aplikacji dla telefonu i Android Auto:
 * ustawienia (motyw, kafelki, cena, korekty), trasa i spalanie, kody bledow, stan adaptera.
 * Kazdy ekran (WebView) dostaje te same dane, wiec telefon i radio pokazuja to samo.
 */
@SuppressLint("StaticFieldLeak")
object Hub {
    private const val TAG = "Hub"
    private const val PREFS = "dash"
    // Kia Rio YB 1.25: tak samo jak na plytce (spalanie z cisnienia w kolektorze)
    private const val ENGINE_L = 1.248
    private const val VE_BASE = 0.85

    lateinit var app: Context
        private set
    private val main = Handler(Looper.getMainLooper())
    private val views = CopyOnWriteArrayList<WebView>()
    @Volatile var resumedActivity: Activity? = null

    // ---- ustawienia
    @Volatile var price = 6.49
    @Volatile var cal = 100.0
    @Volatile var dcal = 100.0
    @Volatile private var uiJson = ""

    // ---- trasa
    @Volatile private var km = 0.0
    @Volatile private var litres = 0.0
    private var lastT = 0L
    private var lastSpd = 0.0
    private var lastLph = 0.0
    private var lastSave = 0L
    @Volatile private var lph = 0.0
    @Volatile private var vals: Map<String, Double> = emptyMap()

    // ---- stan
    @Volatile private var conn = "off"
    @Volatile private var dtcState = "idle"
    @Volatile private var dtcS: List<String> = emptyList()
    @Volatile private var dtcP: List<String> = emptyList()
    @Volatile private var clearing = false
    @Volatile private var pendingToast: String? = null
    @Volatile var wantConnected = true
        private set

    fun init(ctx: Context) {
        if (this::app.isInitialized) return
        app = ctx.applicationContext
        val p = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        price = p.getFloat("price", 6.49f).toDouble()
        cal = p.getFloat("cal", 100f).toDouble()
        dcal = p.getFloat("dcal", 100f).toDouble()
        km = p.getFloat("km", 0f).toDouble()
        litres = p.getFloat("l", 0f).toDouble()
        uiJson = p.getString("ui", "") ?: ""
        wantConnected = p.getBoolean("want", true)
        ObdManager.init(app)
        main.post(pushLoop)
    }

    // ------------------------------------------------------------ ekrany
    fun register(w: WebView) { views.add(w) }
    fun unregister(w: WebView) { views.remove(w) }

    /** Odswiezanie ekranow 5 razy na sekunde (dane na zywo). */
    private val pushLoop = object : Runnable {
        override fun run() {
            if (views.isNotEmpty()) pushObd()
            main.postDelayed(this, 200)
        }
    }

    private fun pushObd() {
        val js = "window.onObd&&onObd(" + JSONObject.quote(snapshot()) + ")"
        for (w in views) w.evaluateJavascript(js, null)
    }

    private fun pushSettings() {
        val js = "window.onSettings&&onSettings(" + JSONObject.quote(settingsJson()) + ")"
        main.post { for (w in views) w.evaluateJavascript(js, null) }
    }

    fun snapshot(): String {
        val v = vals
        val s = JSONObject()
        for ((k, x) in v) s.put(k, x)
        val spd = v["spd"] ?: 0.0
        s.put("lph", lph)
        s.put("l100", if (spd > 3) lph / spd * 100 else lph)
        s.put("km", km); s.put("l", litres)
        s.put("avg", if (km > 0.3) litres / km * 100 else 0.0)
        s.put("price", price); s.put("cal", cal); s.put("dcal", dcal)
        val o = JSONObject()
        o.put("conn", conn)
        adapterInfo().let { o.put("adName", it.first); o.put("adMac", it.second) }
        o.put("s", s)
        o.put("dtc", JSONObject().put("state", dtcState).put("s", JSONArray(dtcS)).put("p", JSONArray(dtcP)))
        pendingToast?.let { o.put("toast", it); pendingToast = null }
        return o.toString()
    }

    private var adCache = "Nie wybrano" to ""
    private var adCacheT = 0L

    /** Nazwa i adres adaptera (odswiezane co 3 s - lista sparowanych to zapytanie do systemu). */
    @SuppressLint("MissingPermission")
    private fun adapterInfo(): Pair<String, String> {
        val now = System.currentTimeMillis()
        if (now - adCacheT > 3000) {
            adCacheT = now
            val dev = try { ObdManager.findAdapter(app) } catch (e: Exception) { null }
            val name = try { dev?.name } catch (e: SecurityException) { null }
            adCache = (name ?: dev?.address ?: "Nie wybrano") to (dev?.address ?: "")
        }
        return adCache
    }

    fun invalidateAdapter() { adCacheT = 0L }

    fun settingsJson(): String {
        val o = if (uiJson.isNotEmpty()) try { JSONObject(uiJson) } catch (e: Exception) { JSONObject() } else JSONObject()
        if (!o.has("theme")) o.put("theme", 0)
        if (!o.has("slots")) o.put("slots", JSONArray(listOf("rpm", "spd", "clt", "vb", "l100", "avg", "km", "cost", "load", "iat")))
        if (!o.has("tripSlots")) o.put("tripSlots", JSONArray(listOf("km", "inst", "avg", "used", "cost", "c100", "price")))
        if (!o.has("keep")) o.put("keep", true)
        return o.toString()
    }

    fun saveUi(json: String) {
        if (json == uiJson) return
        uiJson = json
        prefs().edit().putString("ui", json).apply()
        pushSettings()
        main.post { (resumedActivity as? MainActivity)?.applyKeepScreen() }
    }

    fun keepScreenOn(): Boolean = try { JSONObject(settingsJson()).optBoolean("keep", true) } catch (e: Exception) { true }

    fun setNum(key: String, v: Double) {
        when (key) {
            "price" -> price = v.coerceIn(1.0, 20.0)
            "cal" -> cal = v.coerceIn(50.0, 150.0)
            "dcal" -> dcal = v.coerceIn(80.0, 120.0)
            else -> return
        }
        prefs().edit().putFloat(key, v.toFloat()).apply()
    }

    fun toast(msg: String) { pendingToast = msg }

    // ------------------------------------------------------------ polaczenie
    fun connect(ctx: Context) {
        wantConnected = true
        prefs().edit().putBoolean("want", true).apply()
        ObdService.start(ctx)
    }

    fun disconnect() {
        wantConnected = false
        prefs().edit().putBoolean("want", false).apply()
        ObdService.stop(app)
    }

    /** Ekran (telefon albo radio) sie pojawil: polacz, jezeli uzytkownik nie rozlaczyl recznie. */
    fun autoStart(ctx: Context) { if (wantConnected) ObdService.start(ctx) }

    fun onState(s: ObdManager.State) {
        conn = when (s) {
            ObdManager.State.STOPPED -> "off"
            ObdManager.State.NO_ADAPTER -> "noad"
            ObdManager.State.CONNECTING -> "bt"
            ObdManager.State.INIT -> "elm"
            ObdManager.State.NO_ECU -> "ecu"
            ObdManager.State.RUNNING -> "on"
        }
        if (s != ObdManager.State.RUNNING) { vals = emptyMap(); lph = 0.0; lastT = 0L }
        main.post { ObdService.updateNotification(conn) }
    }

    // ------------------------------------------------------------ trasa i spalanie
    fun onValues(v: Map<String, Double>) {
        vals = v
        val rpm = v["rpm"] ?: 0.0
        val map = v["map"]
        val iat = v["iat"] ?: 25.0
        val trim = (v["stft"] ?: 0.0) + (v["ltft"] ?: 0.0)
        // gestosc powietrza z MAP i temperatury -> masa powietrza -> paliwo (stechiometria 14.7, 745 g/l)
        lph = if (rpm > 0 && map != null) {
            val rho = map * 1000 / (287.05 * (iat + 273.15))
            val airGs = rho * ENGINE_L * 1e-3 * rpm / 120 * VE_BASE * 1000
            (airGs / 14.7 * (1 + trim / 100) * 3600 / 745 * cal / 100).coerceAtLeast(0.0)
        } else 0.0
        val spd = v["spd"] ?: 0.0
        val now = System.currentTimeMillis()
        if (lastT != 0L) {
            val dt = (now - lastT) / 1000.0
            if (dt in 0.0..10.0) {   // dluzsza przerwa = utracone dane, nie zgadujemy
                km += (spd + lastSpd) / 2 * dt / 3600 * dcal / 100
                litres += (lph + lastLph) / 2 * dt / 3600
            }
        }
        lastT = now; lastSpd = spd; lastLph = lph
        if (now - lastSave > 10_000) { lastSave = now; saveTrip() }
    }

    fun resetTrip() { km = 0.0; litres = 0.0; saveTrip() }

    private fun saveTrip() { prefs().edit().putFloat("km", km.toFloat()).putFloat("l", litres.toFloat()).apply() }

    // ------------------------------------------------------------ kody bledow
    fun readDtc() {
        if (conn != "on") { dtcState = if (dtcS.isEmpty() && dtcP.isEmpty()) "idle" else dtcState; toast(notReadyMsg()); return }
        clearing = false; dtcState = "busy"; ObdManager.requestReadDtc()
    }

    fun clearDtc() {
        if (conn != "on") { dtcState = "idle"; toast(notReadyMsg()); return }
        clearing = true; dtcState = "busy"; ObdManager.requestClearDtc()
    }

    private fun notReadyMsg() = if (conn == "ecu") "Włącz zapłon – sterownik silnika nie odpowiada" else "Najpierw połącz z adapterem OBD"

    fun onDtcBusy() { dtcState = "busy" }

    fun onDtc(d: ObdManager.Dtc) {
        dtcS = d.first; dtcP = d.second
        dtcState = if (clearing) "cleared" else "read"
        clearing = false
    }

    // ------------------------------------------------------------ linki do instrukcji
    /** Otwiera strone na telefonie. Z radia: od razu, jezeli sie da, i zawsze jako powiadomienie. */
    fun openUrl(url: String, name: String, fromCar: Boolean) {
        if (!url.startsWith("https://www.kiamanual.com/")) return
        val view = Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val act = resumedActivity
        try {
            if (act != null) { act.startActivity(view); if (!fromCar) return }
            else app.startActivity(view)
        } catch (e: Exception) { Log.w(TAG, "Nie otworzono strony: ${e.message}") }
        if (fromCar) notifyLink(url, name, view)
    }

    private fun notifyLink(url: String, name: String, view: Intent) {
        val nm = app.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("links", "Linki z radia", NotificationManager.IMPORTANCE_HIGH))
        val pi = PendingIntent.getActivity(app, url.hashCode(), view, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n = NotificationCompat.Builder(app, "links")
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("Instrukcja: $name")
            .setContentText("Dotknij, aby otworzyć stronę naprawy")
            .setContentIntent(pi).setAutoCancel(true).build()
        try { nm.notify(abs(url.hashCode()), n) } catch (e: SecurityException) { }
    }

    private fun prefs() = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
}

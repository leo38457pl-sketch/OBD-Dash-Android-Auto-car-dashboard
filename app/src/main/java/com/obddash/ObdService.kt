package com.obddash

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat

/**
 * Trzyma polaczenie z adapterem OBD, gdy ekran telefonu jest wylaczony albo aplikacja dziala tylko w Android Auto.
 * Jezeli system nie pozwoli wystartowac uslugi (np. start z tla), odczyt i tak rusza - dziala, dopoki zyje proces.
 */
class ObdService : Service() {

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Hub.init(this)
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID, build(this, "Łączenie…"), ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
            else startForeground(ID, build(this, "Łączenie…"))
        } catch (e: Exception) {
            Log.w("ObdService", "Bez uslugi pierwszoplanowej: ${e.message}")
        }
        ObdManager.start(this)
        return START_STICKY
    }

    override fun onDestroy() {
        ObdManager.stop()
        super.onDestroy()
    }

    companion object {
        private const val ID = 7
        private const val CH = "obd_cichy"

        fun start(ctx: Context) {
            Hub.init(ctx)
            // bez zgody na Bluetooth Android 14 zamknalby aplikacje przy starcie uslugi - wtedy bez niej
            if (Build.VERSION.SDK_INT >= 31 && ctx.checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                ObdManager.start(ctx); return
            }
            try {
                val i = Intent(ctx, ObdService::class.java)
                if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
            } catch (e: Exception) {
                Log.w("ObdService", "Usluga nie wystartowala (${e.message}) - odczyt bez niej")
                ObdManager.start(ctx)
            }
        }

        fun stop(ctx: Context) {
            ObdManager.stop()
            ctx.stopService(Intent(ctx, ObdService::class.java))
        }

        private var lastText = ""
        fun updateNotification(conn: String) {
            if (!ObdManager.isRunning) return
            val t = when (conn) {
                "on" -> "Odczyt z silnika"
                "bt" -> "Łączenie z adapterem…"
                "elm" -> "Start ELM327…"
                "ecu" -> "Adapter połączony – zapłon wyłączony?"
                "noad" -> "Nie znaleziono adaptera OBD"
                else -> return
            }
            if (t == lastText) return
            lastText = t
            try { Hub.app.getSystemService(NotificationManager::class.java).notify(ID, build(Hub.app, t)) } catch (e: SecurityException) { }
        }

        private fun build(ctx: Context, text: String): Notification {
            val nm = ctx.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel(CH, "Połączenie OBD", NotificationManager.IMPORTANCE_MIN).apply { setShowBadge(false) })
            val open = PendingIntent.getActivity(ctx, 0, Intent(ctx, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
            return NotificationCompat.Builder(ctx, CH)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle("OBD Dash")
                .setContentText(text)
                .setContentIntent(open)
                .setOngoing(true).setSilent(true).setOnlyAlertOnce(true)
                .build()
        }
    }
}

package com.obddash.car

import android.annotation.SuppressLint
import android.app.Presentation
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Color
import android.graphics.Rect
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.os.SystemClock
import android.util.Log
import android.view.InputDevice
import android.view.MotionEvent
import android.view.ViewGroup
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.car.app.AppManager
import androidx.car.app.CarAppService
import androidx.car.app.CarContext
import androidx.car.app.Screen
import androidx.car.app.Session
import androidx.car.app.SurfaceCallback
import androidx.car.app.SurfaceContainer
import androidx.car.app.model.Action
import androidx.car.app.model.ActionStrip
import androidx.car.app.model.CarIcon
import androidx.core.graphics.drawable.IconCompat
import androidx.car.app.model.Template
import androidx.car.app.navigation.model.NavigationTemplate
import androidx.car.app.validation.HostValidator
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import com.obddash.Bridge
import com.obddash.Hub
import com.obddash.R

/**
 * Android Auto. Aplikacja jest w kategorii "nawigacja" - tylko takie aplikacje moga rysowac
 * wlasny obraz na ekranie radia (inne dostaja wylacznie gotowe listy i siatki Google).
 * Na powierzchni radia pokazujemy ten sam ekran co w podgladzie (assets/web/radio.html).
 */
class DashCarService : CarAppService() {
    override fun createHostValidator(): HostValidator =
        if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) HostValidator.ALLOW_ALL_HOSTS_VALIDATOR
        else HostValidator.Builder(applicationContext).addAllowedHosts(androidx.car.app.R.array.hosts_allowlist_sample).build()

    override fun onCreateSession(): Session = DashSession()
}

class DashSession : Session() {
    override fun onCreateScreen(intent: Intent): Screen {
        Hub.init(carContext)
        Hub.autoStart(carContext)
        return DashScreen(carContext)
    }
}

class DashScreen(ctx: CarContext) : Screen(ctx), SurfaceCallback {
    private var renderer: SurfaceRenderer? = null

    init {
        ctx.getCarService(AppManager::class.java).setSurfaceCallback(this)
        lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onDestroy(owner: LifecycleOwner) { renderer?.release(); renderer = null }
        })
    }

    override fun onGetTemplate(): Template {
        // szablon nawigacyjny wymaga paska akcji: jedna mala ikona = polacz ponownie z adapterem
        val icon = CarIcon.Builder(IconCompat.createWithResource(carContext, R.drawable.ic_stat)).build()
        val reconnect = Action.Builder().setIcon(icon).setOnClickListener {
            Hub.disconnect(); Hub.connect(carContext); Hub.toast("Łączę ponownie z adapterem OBD…")
        }.build()
        val strip = ActionStrip.Builder().addAction(reconnect).build()
        return NavigationTemplate.Builder().setActionStrip(strip).build()
    }

    override fun onSurfaceAvailable(c: SurfaceContainer) {
        renderer?.release()
        renderer = c.surface?.let { SurfaceRenderer(carContext, c) }
    }

    override fun onVisibleAreaChanged(r: Rect) { renderer?.setArea(r) }
    override fun onStableAreaChanged(r: Rect) { renderer?.setStable(r) }
    override fun onSurfaceDestroyed(c: SurfaceContainer) { renderer?.release(); renderer = null }
    override fun onClick(x: Float, y: Float) { renderer?.click(x, y) }
    override fun onScroll(dx: Float, dy: Float) { renderer?.scroll(dx, dy) }
}

/** Ekran radia: WebView na wirtualnym wyswietlaczu, ktorego obraz trafia na powierzchnie Android Auto. */
class SurfaceRenderer(private val ctx: CarContext, private val sc: SurfaceContainer) {
    private var vd: VirtualDisplay? = null
    private var pres: Presentation? = null
    private var web: WebView? = null
    private var area = Rect(0, 0, sc.width, sc.height)
    private var lastX = sc.width * 0.6f
    private var lastY = sc.height * 0.6f
    private var loaded = false

    init {
        try { create() } catch (e: Exception) { Log.e("AA", "Nie mozna utworzyc ekranu radia", e) }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun create() {
        val dm = ctx.getSystemService(DisplayManager::class.java)
        val d = dm.createVirtualDisplay("OBDDash", sc.width, sc.height, sc.dpi, sc.surface, 0)
        vd = d
        val p = Presentation(ctx, d.display, R.style.Theme_OBDDash_Car)
        val w = WebView(p.context)
        w.setBackgroundColor(Color.BLACK)
        w.settings.javaScriptEnabled = true
        w.addJavascriptInterface(Bridge(ctx, true), "Native")
        w.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) { loaded = true; applyArea() }
            override fun shouldOverrideUrlLoading(view: WebView, req: android.webkit.WebResourceRequest) = true
        }
        p.setContentView(w, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        p.show()
        w.loadUrl("file:///android_asset/web/radio.html")
        Hub.register(w)
        pres = p; web = w
    }

    fun setArea(r: Rect) { if (!r.isEmpty) { area = Rect(r); applyArea() } }
    fun setStable(r: Rect) { if (area.isEmpty && !r.isEmpty) { area = Rect(r); applyArea() } }

    private fun applyArea() {
        if (!loaded) return
        web?.evaluateJavascript("window.aaLayout&&aaLayout(${area.left},${area.top},${area.width()},${area.height()})", null)
    }

    fun click(x: Float, y: Float) {
        val w = web ?: return
        lastX = x; lastY = y
        val t = SystemClock.uptimeMillis()
        fun ev(a: Int, at: Long) = MotionEvent.obtain(t, at, a, x, y, 0).apply { source = InputDevice.SOURCE_TOUCHSCREEN }
        val down = ev(MotionEvent.ACTION_DOWN, t)
        val up = ev(MotionEvent.ACTION_UP, t + 40)
        w.dispatchTouchEvent(down); w.dispatchTouchEvent(up)
        down.recycle(); up.recycle()
    }

    fun scroll(dx: Float, dy: Float) {
        web?.evaluateJavascript("window.aaScroll&&aaScroll($lastX,$lastY,$dx,$dy)", null)
    }

    fun release() {
        web?.let { Hub.unregister(it); it.destroy() }
        web = null
        try { pres?.dismiss() } catch (e: Exception) { }
        pres = null
        vd?.release(); vd = null
    }
}

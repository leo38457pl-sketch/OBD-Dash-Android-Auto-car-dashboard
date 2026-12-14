package com.obddash

import android.content.Context
import android.webkit.JavascriptInterface
import org.json.JSONArray
import org.json.JSONObject

/** Most JavaScript -> Kotlin (window.Native) dla ekranu telefonu i ekranu radia. */
class Bridge(private val ctx: Context, private val fromCar: Boolean) {
    @JavascriptInterface fun settings(): String = Hub.settingsJson()
    @JavascriptInterface fun snapshot(): String = Hub.snapshot()
    @JavascriptInterface fun ready() {}
    @JavascriptInterface fun saveUi(json: String) = Hub.saveUi(json)
    @JavascriptInterface fun setNum(key: String, v: Double) = Hub.setNum(key, v)
    @JavascriptInterface fun keepScreen(on: Boolean) {}
    @JavascriptInterface fun connect() = Hub.connect(ctx)
    @JavascriptInterface fun disconnect() = Hub.disconnect()
    @JavascriptInterface fun readDtc() = Hub.readDtc()
    @JavascriptInterface fun clearDtc() = Hub.clearDtc()
    @JavascriptInterface fun resetTrip() = Hub.resetTrip()
    @JavascriptInterface fun openUrl(url: String, name: String) = Hub.openUrl(url, name, fromCar)

    @JavascriptInterface fun adapters(): String {
        val a = JSONArray()
        for ((name, mac, kind) in ObdManager.bondedWithKind(ctx)) a.put(JSONObject().put("name", name).put("mac", mac).put("kind", kind))
        return a.toString()
    }

    @JavascriptInterface fun pickAdapter(mac: String) {
        Hub.connect(ctx)
        ObdManager.saveAddress(ctx, mac)
        Hub.invalidateAdapter()
    }
}

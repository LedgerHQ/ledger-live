package com.ledger.widgets.core

import android.net.Uri
import org.json.JSONObject

object WidgetLink {
    fun uri(
        host: String,
        path: String = "",
        widget: String,
        size: String,
        extra: Map<String, String> = emptyMap(),
    ): Uri {
        val trackData = JSONObject((extra + mapOf("widget" to widget, "size" to size)).toSortedMap() as Map<*, *>)
        return Uri.Builder()
            .scheme("ledgerwallet")
            .authority(host)
            .path(path)
            .appendQueryParameter("ajs_prop_source", "widget")
            .appendQueryParameter("ajs_prop_campaign", widget)
            .appendQueryParameter("ajs_prop_track_data", trackData.toString())
            .build()
    }
}

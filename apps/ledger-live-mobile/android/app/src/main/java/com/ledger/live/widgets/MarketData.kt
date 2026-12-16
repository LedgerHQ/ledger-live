package com.ledger.live.widgets

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.util.Base64
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import org.json.JSONArray
import org.json.JSONObject

data class MarketAsset(
    val id: String,
    val ledgerIds: List<String>,
    val name: String,
    val ticker: String,
    val price: Double?,
    val change24h: Double?,
) {
    fun destination(size: String): Uri? {
        val ledgerId = if (id in ledgerIds) id else ledgerIds.firstOrNull() ?: return null
        return WidgetLink.uri("market", "/$ledgerId", "market", size, mapOf("asset" to id))
    }
}

data class MarketQuote(
    val asset: MarketAsset,
    val price: Double?,
    val points: List<Double>,
    val icon: ByteArray?,
    val iconSource: String?,
) {
    val cdnIcon: ByteArray? get() = icon?.takeIf { iconSource?.let(MarketClient::isIconUrl) == true }
}

data class MarketSnapshot(val date: Long, val quotes: List<MarketQuote>)

class RegionUnavailableException : IOException("Market data is not available in this region")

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

class MarketClient {
    fun assets(currency: String, count: Int, id: String? = null): List<MarketAsset> {
        val pageSize = listOf(1, 5, 20, 50).firstOrNull { it >= count } ?: 50
        val query = mutableMapOf(
            "page" to "0", "pageSize" to "$pageSize", "sort" to "market-cap-rank",
            "supported" to "true", "to" to currency,
        )
        if (id != null) query["ids"] = id
        val array = JSONArray(get(url("/v3/markets", query)))
        val seen = mutableSetOf<String>()
        return List(array.length()) { array.getJSONObject(it) }
            .map { o ->
                val ledgerIds = o.optJSONArray("ledgerIds")
                MarketAsset(
                    id = o.getString("id"),
                    ledgerIds = List(ledgerIds?.length() ?: 0) { ledgerIds!!.getString(it) },
                    name = o.getString("name"),
                    ticker = o.getString("ticker"),
                    price = o.optDoubleOrNull("price"),
                    change24h = o.optDoubleOrNull("priceChangePercentage24h"),
                )
            }
            .filter { seen.add(it.id) }
            .take(count)
    }

    data class QuoteCurrency(val ticker: String, val usdRate: Double)

    fun currency(settings: MarketWidgetSettings): QuoteCurrency {
        val ticker = settings.ticker.lowercase()
        if (ticker == "usd") return QuoteCurrency(ticker, 1.0)
        val supported = if (settings.isCrypto) null else runCatching {
            val array = JSONArray(get(url("/v3/supported/markets/chart/to")))
            List(array.length()) { array.getString(it).lowercase() }
        }.getOrNull()
        val usable = !settings.isCrypto && (supported == null || ticker in supported)
        if (usable) return QuoteCurrency(ticker, 1.0)
        val rates = JSONObject(get(url("/v3/spot/simple", mapOf("froms" to "usd", "to" to ticker))))
        val rate = rates.optDoubleOrNull("USD") ?: rates.optDoubleOrNull("usd")
        if (rate == null || !rate.isFinite() || rate <= 0) throw IOException("No USD rate for $ticker")
        return QuoteCurrency("usd", rate)
    }

    fun points(assetId: String, currency: QuoteCurrency): List<Double> {
        val values = JSONObject(get(url("/v3/markets/chart/1d/${Uri.encode(assetId)}", mapOf("to" to currency.ticker))))
            .getJSONArray("values")
        return List(values.length()) { values.getJSONArray(it) }
            .sortedBy { it.getDouble(0) }
            .map { it.getDouble(1) * currency.usdRate }
    }

    fun iconIndex(): JSONObject = JSONObject(get(URL("https://$ICON_HOST/index.json")))

    fun icon(source: String?): ByteArray? {
        if (source == null || !isIconUrl(source)) return null
        val connection = (URL(source).openConnection() as HttpURLConnection).apply {
            instanceFollowRedirects = false
            connectTimeout = TIMEOUT_MS
            readTimeout = TIMEOUT_MS
        }
        try {
            if (connection.responseCode !in 200..299) return null
            if (connection.contentType?.startsWith("image/") != true) return null
            if (connection.contentLengthLong > MAX_ICON_BYTES) return null
            val bytes = connection.inputStream.use { input ->
                val buffer = ByteArrayOutputStream()
                val chunk = ByteArray(8_192)
                while (true) {
                    val read = input.read(chunk)
                    if (read < 0) break
                    buffer.write(chunk, 0, read)
                    if (buffer.size() > MAX_ICON_BYTES) return null
                }
                buffer.toByteArray()
            }
            val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return null
            val scale = ICON_PIXELS.toFloat() / maxOf(bitmap.width, bitmap.height)
            val scaled = if (scale < 1) Bitmap.createScaledBitmap(
                bitmap, (bitmap.width * scale).toInt(), (bitmap.height * scale).toInt(), true,
            ) else bitmap
            return ByteArrayOutputStream().also { scaled.compress(Bitmap.CompressFormat.PNG, 100, it) }
                .toByteArray()
        } finally {
            connection.disconnect()
        }
    }

    private fun get(url: URL): String {
        val connection = (url.openConnection() as HttpURLConnection).apply {
            setRequestProperty("Accept", "application/json")
            connectTimeout = TIMEOUT_MS
            readTimeout = TIMEOUT_MS
        }
        try {
            val status = connection.responseCode
            if (status == 451) throw RegionUnavailableException()
            if (status !in 200..299) throw IOException("HTTP $status for ${url.path}")
            return connection.inputStream.bufferedReader().use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }

    private fun url(path: String, query: Map<String, String> = emptyMap()): URL {
        val builder = Uri.Builder().scheme("https").authority(CVS_HOST).encodedPath(path)
        query.toSortedMap().forEach { (key, value) -> builder.appendQueryParameter(key, value) }
        return URL(builder.build().toString())
    }

    companion object {
        private const val CVS_HOST = "countervalues.live.ledger.com"
        const val ICON_HOST = "crypto-icons.ledger.com"
        private val ICON_FILE = Regex("^[A-Za-z0-9_-][A-Za-z0-9._-]*\\.png$")
        private const val TIMEOUT_MS = 3_000
        private const val MAX_ICON_BYTES = 256_000L
        private const val ICON_PIXELS = 120

        fun iconUrl(ledgerIds: List<String>, index: JSONObject): String? {
            val file = ledgerIds.firstNotNullOfOrNull { index.optJSONObject(it)?.optString("icon") }
                ?.takeIf { ICON_FILE.matches(it) } ?: return null
            return "https://$ICON_HOST/$file"
        }

        fun isIconUrl(source: String): Boolean {
            val uri = Uri.parse(source)
            return uri.scheme == "https" && uri.host == ICON_HOST && uri.userInfo == null && uri.port == -1
        }
    }
}

class MarketRepository(
    private val store: WidgetStore,
    private val client: MarketClient = MarketClient(),
    private val now: () -> Long = System::currentTimeMillis,
) {
    data class Result(val snapshot: MarketSnapshot, val isCached: Boolean)

    suspend fun snapshot(settings: MarketWidgetSettings, count: Int, id: String? = null): Result {
        val key = "${settings.ticker}.${settings.isCrypto}.$count.${id ?: "default"}"
        val recent = store.cachedMarket(key)?.let(::decode)
            ?.takeIf { now() - it.date < CACHE_LIFETIME_MS }
        return try {
            val currency = client.currency(settings)
            val assets = client.assets(currency.ticker, count, id)
                .filter { id == null || it.id == id }
            if (assets.isEmpty()) throw IOException("No market quotes")
            val cachedIcons = recent?.quotes.orEmpty()
                .mapNotNull { quote -> quote.cdnIcon?.let { quote.asset.id to (it to quote.iconSource) } }
                .toMap()
            val index = if (assets.any { it.id !in cachedIcons }) runCatching { client.iconIndex() }.getOrNull() else null
            val quotes = coroutineScope {
                assets.map { asset ->
                    async {
                        val cached = cachedIcons[asset.id]
                        val source = cached?.second ?: index?.let { MarketClient.iconUrl(asset.ledgerIds, it) }
                        val icon = cached?.first ?: runCatching { client.icon(source) }.getOrNull()
                        val points = if (count > 1) runCatching { client.points(asset.id, currency) }.getOrNull() else null
                        MarketQuote(
                            asset = asset,
                            price = asset.price?.let { it * currency.usdRate },
                            points = points.orEmpty(),
                            icon = icon,
                            iconSource = if (icon == null) null else source,
                        )
                    }
                }.awaitAll()
            }
            val snapshot = MarketSnapshot(now(), quotes)
            store.cacheMarket(key, encode(snapshot))
            Result(snapshot, isCached = false)
        } catch (error: RegionUnavailableException) {
            throw error
        } catch (error: Exception) {
            Result(recent ?: throw error, isCached = true)
        }
    }

    private fun encode(snapshot: MarketSnapshot): String = JSONObject()
        .put("date", snapshot.date)
        .put("quotes", JSONArray(snapshot.quotes.map { quote ->
            JSONObject()
                .put("id", quote.asset.id)
                .put("ledgerIds", JSONArray(quote.asset.ledgerIds))
                .put("name", quote.asset.name)
                .put("ticker", quote.asset.ticker)
                .put("assetPrice", quote.asset.price ?: JSONObject.NULL)
                .put("change24h", quote.asset.change24h ?: JSONObject.NULL)
                .put("price", quote.price ?: JSONObject.NULL)
                .put("points", JSONArray(quote.points))
                .put("icon", quote.cdnIcon?.let { Base64.encodeToString(it, Base64.NO_WRAP) } ?: JSONObject.NULL)
                .put("iconSource", if (quote.cdnIcon != null) quote.iconSource else JSONObject.NULL)
        }))
        .toString()

    private fun decode(json: String): MarketSnapshot? = runCatching {
        val o = JSONObject(json)
        val quotes = o.getJSONArray("quotes")
        MarketSnapshot(o.getLong("date"), List(quotes.length()) { index ->
            val q = quotes.getJSONObject(index)
            val ledgerIds = q.getJSONArray("ledgerIds")
            val points = q.getJSONArray("points")
            MarketQuote(
                asset = MarketAsset(
                    id = q.getString("id"),
                    ledgerIds = List(ledgerIds.length()) { ledgerIds.getString(it) },
                    name = q.getString("name"),
                    ticker = q.getString("ticker"),
                    price = q.optDoubleOrNull("assetPrice"),
                    change24h = q.optDoubleOrNull("change24h"),
                ),
                price = q.optDoubleOrNull("price"),
                points = List(points.length()) { points.getDouble(it) },
                icon = q.optStringOrNull("icon")?.let { Base64.decode(it, Base64.NO_WRAP) },
                iconSource = q.optStringOrNull("iconSource"),
            )
        })
    }.getOrNull()

    companion object {
        const val CACHE_LIFETIME_MS = 3_600_000L
    }
}

private fun JSONObject.optDoubleOrNull(name: String): Double? =
    if (isNull(name)) null else optDouble(name).takeIf { it.isFinite() }

private fun JSONObject.optStringOrNull(name: String): String? =
    if (isNull(name)) null else optString(name)

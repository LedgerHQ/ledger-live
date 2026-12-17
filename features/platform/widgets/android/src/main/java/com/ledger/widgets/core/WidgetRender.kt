package com.ledger.widgets.core

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.graphics.Shader
import android.net.Uri
import android.text.SpannableString
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.view.View
import android.widget.RemoteViews
import android.graphics.Typeface
import androidx.core.graphics.ColorUtils
import com.ledger.widgets.R
import kotlin.math.roundToInt
import com.ledger.widgets.market.MarketQuote

object WidgetRender {
    fun color(context: Context, id: Int): Int = context.resources.getColor(id, context.theme)

    fun trendColor(context: Context, change: Double?): Int = when {
        change == null || change == 0.0 -> color(context, R.color.widget_muted)
        change > 0 -> color(context, R.color.widget_up)
        else -> color(context, R.color.widget_down)
    }

    fun amount(context: Context, formatted: String, decimalSeparator: String): CharSequence {
        val text = SpannableString(formatted)
        val start = formatted.lastIndexOf(decimalSeparator)
        if (start >= 0 && formatted.getOrNull(start + 1)?.isDigit() == true) {
            var end = start + 1
            while (end < formatted.length && formatted[end].isDigit()) end++
            text.setSpan(RelativeSizeSpan(20f / 28f), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            text.setSpan(
                ForegroundColorSpan(color(context, R.color.widget_muted)), start, end,
                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE,
            )
        }
        return text
    }

    fun trend(
        context: Context,
        views: RemoteViews,
        change: Double?,
        formatter: WidgetAmountFormatter,
        prefix: String = "trend",
    ) {
        val ids = TrendIds.of(prefix)
        views.setViewVisibility(ids.up, View.GONE)
        views.setViewVisibility(ids.down, View.GONE)
        views.setViewVisibility(ids.flat, View.GONE)
        when {
            change == null -> {
                views.setViewVisibility(ids.flat, View.VISIBLE)
                views.setTextViewText(ids.flat, "—")
                views.setContentDescription(ids.flat, context.getString(R.string.widget_one_day_change_unavailable))
            }
            change == 0.0 -> {
                views.setViewVisibility(ids.flat, View.VISIBLE)
                views.setTextViewText(ids.flat, formatter.percentMagnitude(0.0))
                views.setContentDescription(ids.flat, context.getString(R.string.widget_one_day_change, formatter.signedPercent(0.0)))
            }
            change > 0 -> {
                views.setViewVisibility(ids.up, View.VISIBLE)
                views.setTextViewText(ids.upText, formatter.percentMagnitude(change))
                views.setContentDescription(ids.up, context.getString(R.string.widget_one_day_change, formatter.signedPercent(change)))
            }
            else -> {
                views.setViewVisibility(ids.down, View.VISIBLE)
                views.setTextViewText(ids.downText, formatter.percentMagnitude(change))
                views.setContentDescription(ids.down, context.getString(R.string.widget_one_day_change, formatter.signedPercent(change)))
            }
        }
    }

    private data class TrendIds(val up: Int, val upText: Int, val down: Int, val downText: Int, val flat: Int) {
        companion object {
            fun of(prefix: String) = if (prefix == "row") TrendIds(
                R.id.row_trend_up, R.id.row_trend_up_text, R.id.row_trend_down,
                R.id.row_trend_down_text, R.id.row_trend_flat,
            ) else TrendIds(
                R.id.trend_up, R.id.trend_up_text, R.id.trend_down, R.id.trend_down_text, R.id.trend_flat,
            )
        }
    }

    fun sparkline(context: Context, values: List<Double>, color: Int, widthDp: Int, heightDp: Int): Bitmap? {
        if (values.size < 2) return null
        val density = context.resources.displayMetrics.density
        val width = (widthDp * density).roundToInt()
        val height = (heightDp * density).roundToInt()
        val min = values.min()
        val max = values.max()
        val inset = density
        val path = Path()
        values.forEachIndexed { index, value ->
            val x = inset + (width - 2 * inset) * index / (values.size - 1)
            val ratio = if (max == min) 0.5 else 1 - (value - min) / (max - min)
            val y = (inset + (height - 2 * inset) * ratio).toFloat()
            if (index == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
        val area = Path(path).apply {
            lineTo(width - inset, height.toFloat())
            lineTo(inset, height.toFloat())
            close()
        }
        return Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888).also { bitmap ->
            val canvas = Canvas(bitmap)
            canvas.drawPath(area, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = LinearGradient(
                    0f, 0f, 0f, height.toFloat(),
                    ColorUtils.setAlphaComponent(color, 69), ColorUtils.setAlphaComponent(color, 0),
                    Shader.TileMode.CLAMP,
                )
            })
            canvas.drawPath(path, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = color
                style = Paint.Style.STROKE
                strokeWidth = 1.2f * density
                strokeCap = Paint.Cap.ROUND
                strokeJoin = Paint.Join.ROUND
            })
        }
    }

    fun icon(context: Context, quote: MarketQuote, sizeDp: Int): Bitmap {
        val size = (sizeDp * context.resources.displayMetrics.density).roundToInt()
        quote.cdnIcon?.let { data ->
            BitmapFactory.decodeByteArray(data, 0, data.size)?.let { return circle(it, size) }
        }
        return Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888).also { bitmap ->
            val canvas = Canvas(bitmap)
            val muted = color(context, R.color.widget_muted)
            canvas.drawCircle(size / 2f, size / 2f, size / 2f, Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = ColorUtils.setAlphaComponent(muted, 51)
            })
            val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = color(context, R.color.widget_base)
                textSize = size * 0.32f
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
                textAlign = Paint.Align.CENTER
            }
            val baseline = size / 2f - (paint.descent() + paint.ascent()) / 2
            canvas.drawText(quote.asset.ticker.take(2).uppercase(), size / 2f, baseline, paint)
        }
    }

    private fun circle(source: Bitmap, size: Int): Bitmap =
        Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888).also { bitmap ->
            val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
            val canvas = Canvas(bitmap)
            canvas.drawCircle(size / 2f, size / 2f, size / 2f, paint)
            paint.xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
            canvas.drawBitmap(source, null, Rect(0, 0, size, size), paint)
        }

    fun open(context: Context, uri: Uri): PendingIntent {
        val intent = Intent(Intent.ACTION_VIEW, uri).setPackage(context.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return PendingIntent.getActivity(
            context, uri.toString().hashCode(), intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
    }

    fun message(context: Context, title: Int, message: Int, link: Uri): RemoteViews =
        RemoteViews(context.packageName, R.layout.widget_message).apply {
            setTextViewText(R.id.message_title, context.getString(title))
            setTextViewText(R.id.message_text, context.getString(message))
            setOnClickPendingIntent(R.id.widget_root, open(context, link))
        }

    fun sizeName(widthDp: Int, heightDp: Int, kind: String): String = when (kind) {
        "rankings" -> if (heightDp >= XLARGE_MIN_HEIGHT_DP) "xlarge" else "large"
        "balance" -> if (widthDp >= LARGE_MIN_WIDTH_DP) "large" else "small"
        "wallet" -> "large"
        else -> "small"
    }

    const val XLARGE_MIN_HEIGHT_DP = 280
    const val LARGE_MIN_WIDTH_DP = 320
}

package com.nukemnext.app.ui.components

import java.text.NumberFormat
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

private val money: NumberFormat = NumberFormat.getCurrencyInstance(Locale.US).apply {
    maximumFractionDigits = 2
    minimumFractionDigits = 0
}

fun formatMoney(amount: Double): String = money.format(amount)

private val dateFormat = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)
private val dateTimeFormat = DateTimeFormatter.ofLocalizedDateTime(FormatStyle.MEDIUM, FormatStyle.SHORT)
private val timeFormat = DateTimeFormatter.ofLocalizedTime(FormatStyle.MEDIUM)

private fun parse(iso: String) = runCatching { Instant.parse(iso).atZone(ZoneId.systemDefault()) }.getOrNull()

fun formatDate(iso: String): String = parse(iso)?.format(dateFormat) ?: iso
fun formatDateTime(iso: String): String = parse(iso)?.format(dateTimeFormat) ?: iso
fun formatTime(iso: String): String = parse(iso)?.format(timeFormat) ?: iso

fun padOrderId(id: Int) = "#" + id.toString().padStart(5, '0')

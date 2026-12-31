package com.dar3kdev.nuvora.domain.rules

fun count(number: Int, one: String, many: String) = if (number == 1) "1 $one" else "$number $many"

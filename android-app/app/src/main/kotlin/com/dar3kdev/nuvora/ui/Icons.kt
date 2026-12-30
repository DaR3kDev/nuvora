package com.dar3kdev.nuvora.ui

import com.dar3kdev.nuvora.R

// Written by `android-app/icons.mjs`: change it there.

object Icons {
    val Transactions = R.drawable.ic_list_details
    val Search = R.drawable.ic_search
    val Back = R.drawable.ic_arrow_left
    val Before = R.drawable.ic_chevron_left
    val After = R.drawable.ic_chevron_right
    val Plus = R.drawable.ic_plus
    val Minus = R.drawable.ic_minus
    val Exchange = R.drawable.ic_arrows_exchange
    val Edit = R.drawable.ic_pencil
    val Trash = R.drawable.ic_trash
    val Calendar = R.drawable.ic_calendar
    val Home = R.drawable.ic_home
    val Pocket = R.drawable.ic_pig_money
    val Wallet = R.drawable.ic_wallet
    val Cash = R.drawable.ic_cash
    val Bank = R.drawable.ic_building_bank
    val Card = R.drawable.ic_credit_card
    val Savings = R.drawable.ic_pig_money
    val Signout = R.drawable.ic_logout
    val Clear = R.drawable.ic_x
    val Check = R.drawable.ic_check
    val Open = R.drawable.ic_chevron_down
    val Close = R.drawable.ic_chevron_up
    val Budget = R.drawable.ic_target
    val Debt = R.drawable.ic_heart_handshake
    val Repeat = R.drawable.ic_repeat
    val Salary = R.drawable.ic_chart_pie
    val Compare = R.drawable.ic_chart_bar
    val Category = R.drawable.ic_tags
    val Report = R.drawable.ic_report_money
    val Help = R.drawable.ic_help_circle
    val Palette = R.drawable.ic_palette
    val Bell = R.drawable.ic_bell
    val Widget = R.drawable.ic_app_window
    val Update = R.drawable.ic_device_mobile_down
    val Lock = R.drawable.ic_lock
    val Key = R.drawable.ic_key
    val Rescue = R.drawable.ic_lifebuoy
    val Devices = R.drawable.ic_devices
    val Import = R.drawable.ic_file_import
    val Download = R.drawable.ic_download
    val Show = R.drawable.ic_eye
    val Hide = R.drawable.ic_eye_off
    val Fingerprint = R.drawable.ic_fingerprint
    val Erase = R.drawable.ic_keyboard_backspace
}

class CategoryLook(val label: String, val icon: Int)

/** By the name that is saved. The most common ones go first. */
val categoryLooks = mapOf(
    "home" to CategoryLook("Hogar", R.drawable.ic_home),
    "bills" to CategoryLook("Facturas", R.drawable.ic_receipt),
    "cart" to CategoryLook("Compras", R.drawable.ic_shopping_cart),
    "food" to CategoryLook("Comida", R.drawable.ic_tools_kitchen_2),
    "transport" to CategoryLook("Transporte", R.drawable.ic_bus),
    "health" to CategoryLook("Salud", R.drawable.ic_first_aid_kit),
    "clothes" to CategoryLook("Ropa", R.drawable.ic_shirt),
    "pets" to CategoryLook("Mascotas", R.drawable.ic_paw),
    "fun" to CategoryLook("Ocio", R.drawable.ic_device_gamepad_2),
    "other" to CategoryLook("Etiqueta", R.drawable.ic_tag),
    "power" to CategoryLook("Luz", R.drawable.ic_bolt),
    "water" to CategoryLook("Agua", R.drawable.ic_droplet),
    "internet" to CategoryLook("Internet", R.drawable.ic_wifi),
    "phone" to CategoryLook("Celular", R.drawable.ic_device_mobile),
    "rent" to CategoryLook("Arriendo", R.drawable.ic_key),
    "repairs" to CategoryLook("Arreglos", R.drawable.ic_tools),
    "furniture" to CategoryLook("Muebles", R.drawable.ic_sofa),
    "laundry" to CategoryLook("Lavandería", R.drawable.ic_wash_machine),
    "plants" to CategoryLook("Plantas", R.drawable.ic_plant),
    "coffee" to CategoryLook("Café", R.drawable.ic_coffee),
    "snacks" to CategoryLook("Antojos", R.drawable.ic_pizza),
    "bread" to CategoryLook("Panadería", R.drawable.ic_bread),
    "drinks" to CategoryLook("Bebidas", R.drawable.ic_beer),
    "sweets" to CategoryLook("Dulces", R.drawable.ic_ice_cream),
    "car" to CategoryLook("Carro", R.drawable.ic_car),
    "motorbike" to CategoryLook("Moto", R.drawable.ic_motorbike),
    "bike" to CategoryLook("Bicicleta", R.drawable.ic_bike),
    "fuel" to CategoryLook("Gasolina", R.drawable.ic_gas_station),
    "parking" to CategoryLook("Parqueadero", R.drawable.ic_parking),
    "travel" to CategoryLook("Viajes", R.drawable.ic_plane),
    "hotel" to CategoryLook("Hospedaje", R.drawable.ic_bed),
    "beach" to CategoryLook("Vacaciones", R.drawable.ic_beach),
    "medicine" to CategoryLook("Medicinas", R.drawable.ic_pill),
    "dentist" to CategoryLook("Odontología", R.drawable.ic_dental),
    "glasses" to CategoryLook("Gafas", R.drawable.ic_eyeglass),
    "gym" to CategoryLook("Gimnasio", R.drawable.ic_barbell),
    "sports" to CategoryLook("Deporte", R.drawable.ic_ball_football),
    "beauty" to CategoryLook("Peluquería", R.drawable.ic_scissors),
    "baby" to CategoryLook("Bebé", R.drawable.ic_baby_carriage),
    "love" to CategoryLook("Pareja", R.drawable.ic_heart),
    "friends" to CategoryLook("Familia y amigos", R.drawable.ic_users),
    "gift" to CategoryLook("Regalo", R.drawable.ic_gift),
    "party" to CategoryLook("Fiestas", R.drawable.ic_confetti),
    "donations" to CategoryLook("Donaciones", R.drawable.ic_heart_handshake),
    "streaming" to CategoryLook("Televisión", R.drawable.ic_device_tv),
    "movies" to CategoryLook("Cine", R.drawable.ic_movie),
    "music" to CategoryLook("Música", R.drawable.ic_music),
    "books" to CategoryLook("Libros", R.drawable.ic_book),
    "photos" to CategoryLook("Fotos", R.drawable.ic_camera),
    "education" to CategoryLook("Educación", R.drawable.ic_school),
    "tech" to CategoryLook("Tecnología", R.drawable.ic_device_laptop),
    "jewelry" to CategoryLook("Joyas", R.drawable.ic_diamond),
    "subscriptions" to CategoryLook("Suscripciones", R.drawable.ic_repeat),
    "shipping" to CategoryLook("Envíos", R.drawable.ic_package),
    "work" to CategoryLook("Trabajo", R.drawable.ic_briefcase),
    "savings" to CategoryLook("Ahorro", R.drawable.ic_pig_money),
    "cash" to CategoryLook("Efectivo", R.drawable.ic_cash),
    "investments" to CategoryLook("Inversiones", R.drawable.ic_trending_up),
    "sales" to CategoryLook("Ventas", R.drawable.ic_building_store),
    "bank" to CategoryLook("Banco", R.drawable.ic_building_bank),
    "card" to CategoryLook("Tarjeta", R.drawable.ic_credit_card),
    "taxes" to CategoryLook("Impuestos", R.drawable.ic_receipt_tax),
    "insurance" to CategoryLook("Seguros", R.drawable.ic_umbrella),
    "fruit" to CategoryLook("Frutas", R.drawable.ic_apple),
    "meat" to CategoryLook("Carnes", R.drawable.ic_meat),
    "fish" to CategoryLook("Pescado", R.drawable.ic_fish),
    "milk" to CategoryLook("Lácteos", R.drawable.ic_milk),
    "lunch" to CategoryLook("Almuerzos", R.drawable.ic_soup),
    "restaurant" to CategoryLook("Restaurante", R.drawable.ic_chef_hat),
    "smoking" to CategoryLook("Cigarrillos", R.drawable.ic_smoking),
    "train" to CategoryLook("Metro", R.drawable.ic_train),
    "boat" to CategoryLook("Barco", R.drawable.ic_ship),
    "luggage" to CategoryLook("Equipaje", R.drawable.ic_luggage),
    "gas" to CategoryLook("Gas", R.drawable.ic_flame),
    "trash" to CategoryLook("Aseo", R.drawable.ic_trash),
    "building" to CategoryLook("Administración", R.drawable.ic_building),
    "appliances" to CategoryLook("Electrodomésticos", R.drawable.ic_fridge),
    "light" to CategoryLook("Iluminación", R.drawable.ic_bulb),
    "paint" to CategoryLook("Pintura", R.drawable.ic_paint),
    "garden" to CategoryLook("Jardín", R.drawable.ic_flower),
    "dogs" to CategoryLook("Perro", R.drawable.ic_dog),
    "cats" to CategoryLook("Gato", R.drawable.ic_cat),
    "doctor" to CategoryLook("Médico", R.drawable.ic_stethoscope),
    "vaccine" to CategoryLook("Vacunas", R.drawable.ic_vaccine),
    "mind" to CategoryLook("Terapia", R.drawable.ic_brain),
    "perfume" to CategoryLook("Perfumes", R.drawable.ic_perfume),
    "shoes" to CategoryLook("Zapatos", R.drawable.ic_shoe),
    "watch" to CategoryLook("Accesorios", R.drawable.ic_device_watch),
    "swimming" to CategoryLook("Natación", R.drawable.ic_swimming),
    "running" to CategoryLook("Correr", R.drawable.ic_run),
    "basketball" to CategoryLook("Baloncesto", R.drawable.ic_ball_basketball),
    "art" to CategoryLook("Arte", R.drawable.ic_palette),
    "headphones" to CategoryLook("Audífonos", R.drawable.ic_headphones),
    "tickets" to CategoryLook("Entradas", R.drawable.ic_ticket),
    "toys" to CategoryLook("Juguetes", R.drawable.ic_horse_toy),
    "bets" to CategoryLook("Juegos", R.drawable.ic_dice_5),
    "supplies" to CategoryLook("Útiles", R.drawable.ic_backpack),
    "languages" to CategoryLook("Idiomas", R.drawable.ic_language),
    "church" to CategoryLook("Iglesia", R.drawable.ic_building_church),
    "christmas" to CategoryLook("Navidad", R.drawable.ic_christmas_tree),
    "legal" to CategoryLook("Trámites", R.drawable.ic_scale),
    "mail" to CategoryLook("Correo", R.drawable.ic_mail),
    "farm" to CategoryLook("Finca", R.drawable.ic_tractor),
    "wallet" to CategoryLook("Billetera", R.drawable.ic_wallet),
    "coins" to CategoryLook("Monedas", R.drawable.ic_coin),
)

/** One from a newer version of the app is not known here yet. */
fun categoryIcon(name: String): Int = (categoryLooks[name] ?: categoryLooks.getValue("other")).icon

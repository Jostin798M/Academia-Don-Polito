// Evita la ventana de consola extra en Windows en compilaciones release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    bloques_lib::run()
}

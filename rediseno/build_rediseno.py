#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generador del rediseño HHHA.
Lee la plantilla (HHHA.template.html) + los datos (seed.json de la raíz) y
escribe HHHA.html: una app de un solo archivo, 100% offline, lista para abrir
con doble clic. No requiere internet ni instalación.

Uso:  python3 rediseno/build_rediseno.py
"""
import json, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
TEMPLATE = os.path.join(AQUI, "HHHA.template.html")
SEED = os.path.join(RAIZ, "seed.json")
OUT = os.path.join(AQUI, "HHHA.html")

def main():
    with open(TEMPLATE, encoding="utf-8") as f:
        html = f.read()
    with open(SEED, encoding="utf-8") as f:
        seed = json.load(f)
    # Solo los datos que consume el rediseño
    datos = {
        "equipos": seed.get("equipos", []),
        "eventos": seed.get("eventos", []),
        "pendientes": seed.get("pendientes", []),
        "tareas": seed.get("tareas", []),
    }
    # JSON compacto; proteger el cierre </script> dentro del bloque embebido
    blob = json.dumps(datos, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    html = html.replace("__SEED__", blob)
    if "__SEED__" in html or "__VIEWS__" in html or "__MODALS__" in html or "__INIT__" in html:
        print("AVISO: quedaron marcadores sin reemplazar en la plantilla.", file=sys.stderr)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    kb = os.path.getsize(OUT) / 1024
    print(f"OK -> {OUT}  ({kb:.0f} KB)  ·  {len(datos['equipos'])} equipos, "
          f"{len(datos['eventos'])} eventos, {len(datos['pendientes'])} pendientes")

if __name__ == "__main__":
    main()

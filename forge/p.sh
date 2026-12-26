#!/bin/bash
cd "$(dirname "$0")"; uv run -q --no-project --with numpy,scipy,scikit-image,shapely,svgpathtools,mapbox_earcut,opencv-python-headless,pillow python pack.py "$@"

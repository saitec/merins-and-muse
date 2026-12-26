#!/bin/bash
# r.sh folder[,folder] samples passes : render. CPU=1 uses the processor (slower, but safe when the graphics card is busy).
# GPU_QUEUE="bash some/queue.sh" puts a queue in front, if you share the card with other renders.
cd "$(dirname "$0")"; ${GPU_QUEUE:-} "${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 -P render.py -- "$@" 2>&1 | grep -E "SHOT|device|Error|error|Trace|line " 

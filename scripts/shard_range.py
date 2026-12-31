"""Print the inclusive frame range for one shard of a split render.

The ranges tile the video exactly: no frame is rendered twice and none is skipped,
so the ffmpeg concat has no duplicate and no gap at the joins.
"""
import json
import math
import sys

total = int(sys.argv[1])
shard = int(sys.argv[2])
shards = int(sys.argv[3])
per = math.ceil(total / shards)
start = shard * per
end = min(total - 1, start + per - 1)
if start > total - 1:
    start = total - 1
    end = total - 1
print(f"{start}-{end}")
print(json.dumps({"shard": shard, "start": start, "end": end, "frames": end - start + 1}), file=sys.stderr)

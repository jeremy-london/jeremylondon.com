# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.6.0", "semhash==0.6.1", "vicinity==0.5.0"]
# ///
"""Run 'uv run scripts/search-baseline.py' with Node 24 on PATH.

Once dependencies are cached, use 'uv run --offline scripts/search-baseline.py'.
The model is always local. Read the actual starter without executing Astro source.
"""
import ast
import json
import subprocess
from importlib.metadata import version
from pathlib import Path

import numpy as np
from semhash import SemHash
from vicinity import Vicinity

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / "src/pages/lab/search.astro").read_text(encoding="utf-8")
first = source.split("const samples = [", 1)[1].strip().splitlines()[0]
query, notes = ast.literal_eval(first.rstrip(","))
items = notes.splitlines()
cutoff = 0.8
if len(items) != len(set(items)):
    raise ValueError("Starter lines must be unique")

# Share the browser's normalization, WordPiece tokenizer and reference loop.
node = """
import {readFileSync} from 'node:fs'
import {encoder} from './src/utils/blink.ts'
import {neighborhood} from './src/utils/neighborhood.ts'
const {query,items,cutoff}=JSON.parse(readFileSync(0,'utf8'))
const embed=encoder(readFileSync('public/ml/potion/vocab.txt','utf8'),
                    readFileSync('public/ml/potion/model.safetensors'))
const vectors=Object.fromEntries([query,...items].map(text=>[text,[...embed(text)]]))
const expected=neighborhood(items,query,embed,cutoff).map(({text,score,duplicate})=>({text,score,duplicate}))
console.log(JSON.stringify({vectors,expected}))
"""
result = subprocess.run(
    ["node", "--experimental-strip-types", "--input-type=module", "-e", node],
    cwd=ROOT, text=True, capture_output=True, check=True,
    input=json.dumps(dict(query=query, items=items, cutoff=cutoff)),
)
reference = json.loads(result.stdout)


class Potion:
    def encode(self, texts):
        return np.array([reference["vectors"][text] for text in texts], dtype=np.float32)


model = Potion()
index = Vicinity.from_vectors_and_items(model.encode(items), items, backend_type="basic")
matches = index.query(model.encode([query]), k=len(items))[0]
ranked = [dict(text=text, score=round(1 - float(distance), 6)) for text, distance in matches]
order = [row["text"] for row in ranked]
expected = reference["expected"]
if order != [row["text"] for row in expected]:
    raise ValueError("Vicinity order differs from the browser ranking")
np.testing.assert_allclose(
    [row["score"] for row in ranked], [row["score"] for row in expected], atol=1e-6
)
dedup = SemHash.from_records(order, model=model, ann_backend="basic")
kept = dedup.self_deduplicate(threshold=cutoff).selected
removed = [text for text in order if text not in kept]
baseline = dict(query=query, cutoff=cutoff, ranked=ranked, kept=kept, removed=removed,
                semhash=version("semhash"), vicinity=version("vicinity"))
target = ROOT / "src/utils/search-baseline.json"
target.write_text(json.dumps(baseline, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
subprocess.run(["node_modules/.bin/biome", "format", "--write", str(target)], cwd=ROOT, check=True)
print("SemHash removed:", removed)
print("Browser removed:", [row["text"] for row in expected if row["duplicate"]])

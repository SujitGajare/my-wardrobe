"""Writes src/vision/labels.json from the phase 1 text embeddings (run once, needs numpy).
usage: python build-labels.py text.npz zs.py out.json"""
import sys, ast, json, base64, numpy as np
npz, src, out = sys.argv[1:]
tree = ast.parse(open(src).read())
P = next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) and n.targets[0].id == 'P')
z = np.load(npz)
rows = [{'type': c, 'text': p} for c in P for p in P[c]]
assert len(rows) == len(z['W']) and [r['type'] for r in rows] == [str(z['C'][i]) for i in z['own']]
json.dump({'size': int(z['W'].shape[1]), 'rows': rows, 'vectors': base64.b64encode(z['W'].astype('<f4').tobytes()).decode()}, open(out, 'w'))
print(len(rows), z['W'].shape)

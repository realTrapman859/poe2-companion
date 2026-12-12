import re, json, sys
def parse(src):
    i = src.index('return') + 6
    n = len(src)
    tok_re = re.compile(r'\s*(?:(--\[\[.*?\]\])|(--[^\n]*)|(\{)|(\})|(,|;)|(=)|(\[)|(\])|("(?:\\.|[^"\\])*")|(\'(?:\\.|[^\'\\])*\')|(-?\d+\.?\d*(?:[eE][-+]?\d+)?)|([A-Za-z_]\w*))', re.S)
    toks = []
    pos = i
    while True:
        m = tok_re.match(src, pos)
        if not m or m.end() == pos:
            if src[pos:].strip(): raise ValueError('bad at %d: %r' % (pos, src[pos:pos+40]))
            break
        pos = m.end()
        g = m.lastindex
        if g in (1, 2): continue
        t = m.group(g)
        kind = {3:'{',4:'}',5:',',6:'=',7:'[',8:']',9:'s',10:'s',11:'n',12:'id'}[g]
        if kind == 's':
            t = bytes(t[1:-1], 'utf-8').decode('unicode_escape').encode('latin-1').decode('utf-8', 'replace')
        elif kind == 'n':
            t = float(t) if ('.' in t or 'e' in t or 'E' in t) else int(t)
        toks.append((kind, t))
    k = 0
    def val():
        nonlocal k
        kind, t = toks[k]
        if kind == '{': return table()
        k += 1
        if kind in ('s', 'n'): return t
        if kind == 'id':
            return {'true': True, 'false': False, 'nil': None}.get(t, t)
        raise ValueError('unexpected %r' % (toks[k-1],))
    def table():
        nonlocal k
        k += 1
        arr, obj = [], {}
        while toks[k][0] != '}':
            if toks[k][0] == '[':
                k += 1; key = val(); k += 1  # ]
                k += 1  # =
                obj[key] = val()
            elif toks[k][0] == 'id' and toks[k+1][0] == '=':
                key = toks[k][1]; k += 2; obj[key] = val()
            else:
                arr.append(val())
            if toks[k][0] == ',': k += 1
        k += 1
        if obj and not arr:
            ks = list(obj.keys())
            if all(isinstance(x, int) for x in ks) and sorted(ks) == list(range(1, len(ks)+1)):
                return [obj[x] for x in range(1, len(ks)+1)]
            return {str(x): v for x, v in obj.items()}
        if arr and not obj: return arr
        if not arr and not obj: return []
        d = {str(i+1): v for i, v in enumerate(arr)}; d.update({str(x): v for x, v in obj.items()}); return d
    return val()
data = parse(open(sys.argv[1], encoding='utf-8').read())
json.dump(data, open(sys.argv[2], 'w'), separators=(',', ':'))
print('top keys:', list(data.keys()))

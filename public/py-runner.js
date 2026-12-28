// Запуск кода ученика (практика Python). Работает в отдельном потоке (module worker) на настоящем Python —
// Pyodide из /pyodide/<версия>/. Python загружается один раз и дальше остаётся наготове; каждый запуск — с чистыми
// переменными. Долгий цикл останавливает сам Python (см. LIMIT), а если не смог — страница останавливает поток.
//
// Запрос:  { codes: [{ code, values?, input?, ask?, seed? }], vars?, fn?, calls? }
//   values — какие значения подставить в переменные ученика, input — что «введёт» сайт вместо input().
//   ask — вводит сам ученик: когда ответы в input кончились, код останавливается на input() и ждёт (waiting).
//   После ответа страница запускает код сначала, уже с этим ответом; seed — чтобы random при этом не менялся.
//   vars — какие переменные ученик должен создать; fn/calls — имя функции и с какими аргументами её вызвать.
// Ответ:   { compileError } или { missing?, cases: [{ logs, error, waiting? }], calls?, fnMissing?, timeout? }
// logs — весь вывод: text — как на экране (с вопросами input и ответами), canon — только print, для сравнения.

const HARNESS = String.raw`
import ast, builtins, json, sys, time, traceback, warnings

LIMIT = 3.0
MAX_LINES = 1000
MAX_TEXT = 200000
FILE = "<code>"

class _Stop(BaseException):
    pass

class _Overflow(BaseException):
    pass

# Код дошёл до input(), а ответа ещё нет
class _Wait(BaseException):
    pass

# Пустой except: не должен ловить остановку на input(), иначе цикл с ним никогда не закончится
class _Bare(ast.NodeTransformer):
    def visit_ExceptHandler(self, node):
        self.generic_visit(node)
        if node.type is None:
            node.type = ast.copy_location(ast.Name("Exception", ast.Load()), node)
        return node

class _Out:
    def __init__(self):
        self.text, self.canon, self.lines, self.size = [], [], 0, 0
        self.waiting = False
    def add(self, shown, printed):
        if self.waiting:
            return
        self.lines += shown.count("\n")
        self.size += len(shown)
        if self.lines > MAX_LINES or self.size > MAX_TEXT:
            raise _Overflow()
        self.text.append(shown)
        self.canon.append(printed)
    def write(self, s):
        self.add(s, s)
        return len(s)
    def flush(self):
        pass
    def isatty(self):
        return False
    def logs(self):
        return [{"text": "".join(self.text), "canon": "".join(self.canon)}]

def _error(e):
    if isinstance(e, _Overflow):
        return {"name": "Overflow", "message": "", "line": None}
    name = type(e).__name__
    if isinstance(e, SyntaxError):
        return {"name": name, "message": e.msg or "", "line": e.lineno}
    line = None
    for frame, number in traceback.walk_tb(e.__traceback__):
        if frame.f_code.co_filename == FILE:
            line = number
    last = "".join(traceback.format_exception_only(e)).strip()
    message = last[len(name) + 2:] if last.startswith(name + ": ") else str(e)
    return {"name": name, "message": message, "line": line}

# Где ученик создаёт переменную: первое присваивание на верхнем уровне (и a, b = 1, 2)
def _find(tree, name):
    for stmt in tree.body:
        if isinstance(stmt, ast.AnnAssign) and stmt.value is not None:
            if isinstance(stmt.target, ast.Name) and stmt.target.id == name:
                return stmt, None
        if not isinstance(stmt, ast.Assign):
            continue
        for target in stmt.targets:
            if isinstance(target, ast.Name) and target.id == name:
                return stmt, None
            if isinstance(target, ast.Tuple) and isinstance(stmt.value, ast.Tuple) and len(target.elts) == len(stmt.value.elts):
                for i, item in enumerate(target.elts):
                    if isinstance(item, ast.Name) and item.id == name:
                        return stmt, i
    return None

def _put(tree, name, value):
    place = _find(tree, name)
    if place is None:
        return
    stmt, i = place
    old = stmt.value if i is None else stmt.value.elts[i]
    new = ast.parse(repr(value), mode="eval").body
    for node in ast.walk(new):
        if hasattr(node, "lineno"):
            ast.copy_location(node, old)
    if i is None:
        stmt.value = new
    else:
        stmt.value.elts[i] = new

def _tracer(deadline):
    def trace(frame, event, arg):
        if time.monotonic() > deadline:
            raise _Stop()
        return trace
    return trace

def _guard(deadline, work):
    sys.settrace(_tracer(deadline))
    try:
        return work()
    finally:
        sys.settrace(None)

def _same(value):
    if isinstance(value, float):
        value = round(value, 9)
        return int(value) if value == value and abs(value) < 1e15 and value == int(value) else value
    if type(value) in (list, tuple):
        return type(value)(_same(v) for v in value)
    if type(value) is dict:
        return {k: _same(value[k]) for k in sorted(value, key=repr)}
    return value

def _handle(request):
    deadline = time.monotonic() + LIMIT
    codes = request["codes"]
    try:
        first = ast.parse(codes[0]["code"], FILE)
        compile(first, FILE, "exec")
    except (SyntaxError, ValueError, RecursionError) as e:
        return {"compileError": _error(e)}
    reply = {"cases": []}
    for name in request.get("vars") or []:
        if _find(first, name) is None:
            reply["missing"] = name
            break
    fn_name = request.get("fn")
    for n, item in enumerate(codes):
        out, error, scope = _Out(), None, None
        lines = list(item.get("input") or [])
        def ask(prompt="", /):
            if not lines:
                out.write(str(prompt))
                if item.get("ask"):
                    out.waiting = True
                    raise _Wait()
                raise EOFError("EOF when reading a line")
            answer = lines.pop(0)
            out.add(str(prompt) + answer + "\n", "")
            return answer
        try:
            tree = ast.parse(item["code"], FILE)
            for name, value in (item.get("values") or {}).items():
                _put(tree, name, value)
            if item.get("ask"):
                tree = _Bare().visit(tree)
            random.seed(item.get("seed"))
            program = compile(tree, FILE, "exec")
            tools = dict(vars(builtins), input=ask)
            scope = {"__name__": "__main__", "__builtins__": tools}
            sys.stdout = out
            _guard(deadline, lambda: exec(program, scope))
        except _Stop:
            reply["timeout"] = not out.waiting
        except SystemExit:
            pass
        except BaseException as e:
            error = _error(e)
        finally:
            sys.stdout = sys.__stdout__
        if out.waiting:
            reply["cases"].append({"logs": out.logs(), "error": None, "waiting": True})
            return reply
        reply["cases"].append({"logs": out.logs(), "error": error})
        if reply.get("timeout"):
            return reply
        if n == 0 and fn_name and error is None:
            fn = scope.get(fn_name)
            if not callable(fn):
                reply["fnMissing"] = True
                continue
            reply["calls"] = []
            for args in request.get("calls") or []:
                result = {"value": None, "error": None}
                sys.stdout = _Out()
                try:
                    value = _guard(deadline, lambda: fn(*json.loads(json.dumps(args))))
                    result["value"] = {"text": repr(value)[:5000], "canon": repr(_same(value))[:5000]}
                except _Stop:
                    return {"timeout": True, "cases": reply["cases"]}
                except BaseException as e:
                    result["error"] = _error(e)
                finally:
                    sys.stdout = sys.__stdout__
                reply["calls"].append(result)
    return reply

def handle(text):
    return json.dumps(_handle(json.loads(text)))

sys.setrecursionlimit(400)
warnings.simplefilter("ignore")
# Коду ученика браузер и сеть не нужны
for _name in ("js", "pyodide_js"):
    sys.modules[_name] = None
import random, math, datetime
`;

const post = self.postMessage.bind(self);

async function start() {
  const base = new URL(`/pyodide/${new URL(self.location.href).searchParams.get("v")}/`, self.location.href).href;
  const { loadPyodide } = await import(base + "pyodide.mjs");
  const python = await loadPyodide({ indexURL: base });
  python.runPython(HARNESS);
  return python.globals.get("handle");
}

const ready = start();
ready.then(
  () => post({ type: "ready" }),
  (error) => post({ type: "failed", message: String((error && error.message) || error) }),
);

self.onmessage = async (event) => {
  try {
    const handle = await ready;
    post({ type: "done", reply: JSON.parse(handle(JSON.stringify(event.data))) });
  } catch (error) {
    // Python сломался целиком (например, слишком глубокая рекурсия): страница запустит новый поток
    post({ type: "crashed", message: String((error && error.message) || error) });
  }
};

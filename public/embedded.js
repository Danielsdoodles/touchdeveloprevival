var TDev;
(function (TDev) {
    var Embedded;
    (function (Embedded) {
        var Helpers;
        (function (Helpers) {
            Helpers.librarySymbol = "♻";
            var cppKeywords = {
                "alignas": null,
                "alignof": null,
                "and": null,
                "and_eq": null,
                "asm": null,
                "auto": null,
                "bitand": null,
                "bitor": null,
                "bool": null,
                "break": null,
                "case": null,
                "catch": null,
                "char": null,
                "char16_t": null,
                "char32_t": null,
                "class": null,
                "compl": null,
                "concept": null,
                "const": null,
                "constexpr": null,
                "const_cast": null,
                "continue": null,
                "decltype": null,
                "default": null,
                "delete": null,
                "do": null,
                "double": null,
                "dynamic_cast": null,
                "else": null,
                "enum": null,
                "explicit": null,
                "export": null,
                "extern": null,
                "false": null,
                "float": null,
                "for": null,
                "friend": null,
                "goto": null,
                "if": null,
                "inline": null,
                "int": null,
                "long": null,
                "mutable": null,
                "namespace": null,
                "new": null,
                "noexcept": null,
                "not": null,
                "not_eq": null,
                "nullptr": null,
                "operator": null,
                "or": null,
                "or_eq": null,
                "private": null,
                "protected": null,
                "public": null,
                "register": null,
                "reinterpret_cast": null,
                "requires": null,
                "return": null,
                "short": null,
                "signed": null,
                "sizeof": null,
                "static": null,
                "static_assert": null,
                "static_cast": null,
                "struct": null,
                "switch": null,
                "template": null,
                "this": null,
                "thread_local": null,
                "throw": null,
                "true": null,
                "try": null,
                "typedef": null,
                "typeid": null,
                "typename": null,
                "union": null,
                "unsigned": null,
                "using": null,
                "virtual": null,
                "void": null,
                "volatile": null,
                "wchar_t": null,
                "while": null,
                "xor": null,
                "xor_eq ": null,
            };
            var operatorTable = {
                "boolean::not": { prio: 3, right: false, op: "!" },
                "number::/": { prio: 5, right: true, op: "/" },
                "number::*": { prio: 5, right: false, op: "*" },
                "number::+": { prio: 6, right: false, op: "+" },
                "number::-": { prio: 6, right: true, op: "-" },
                "number::<": { prio: 8, right: false, op: "<" },
                "number::≤": { prio: 8, right: false, op: "<=" },
                "number::>": { prio: 8, right: false, op: ">" },
                "number::≥": { prio: 8, right: false, op: ">=" },
                "number::≠": { prio: 9, right: false, op: "!=" },
                "number::=": { prio: 9, right: false, op: "==" },
                "boolean::and": { prio: 13, right: false, op: "&&" },
                "boolean::or": { prio: 14, right: false, op: "||" },
            };
            function lookupOperator(op) {
                return operatorTable[op];
            }
            Helpers.lookupOperator = lookupOperator;
            function setPriority(e, p) {
                return {
                    usedNames: e.usedNames,
                    localNames: e.localNames,
                    globalNameMap: e.globalNameMap,
                    libName: e.libName,
                    priority: p,
                    indent: e.indent,
                    promotedIds: e.promotedIds,
                };
            }
            Helpers.setPriority = setPriority;
            function priority(e) {
                return e.priority;
            }
            Helpers.priority = priority;
            function resetPriority(e) {
                return setPriority(e, 16);
            }
            Helpers.resetPriority = resetPriority;
            function indent(e) {
                return {
                    usedNames: e.usedNames,
                    localNames: e.localNames,
                    globalNameMap: e.globalNameMap,
                    libName: e.libName,
                    priority: e.priority,
                    indent: e.indent + "  ",
                    promotedIds: e.promotedIds,
                };
            }
            Helpers.indent = indent;
            function markPromoted(e, id) {
                e.promotedIds[id] = true;
            }
            Helpers.markPromoted = markPromoted;
            function isPromoted(e, id) {
                return e.promotedIds[id];
            }
            Helpers.isPromoted = isPromoted;
            function emptyEnv(g, libName) {
                var usedNames = {};
                var m = libName ? g.libraries[libName] : g.program;
                Object.keys(m).forEach(function (tdIdent) {
                    var cppIdent = m[tdIdent];
                    usedNames[cppIdent] = true;
                });
                return {
                    usedNames: usedNames,
                    localNames: {},
                    globalNameMap: g,
                    libName: libName,
                    indent: "",
                    priority: 16,
                    promotedIds: {},
                };
            }
            Helpers.emptyEnv = emptyEnv;
            function currentMap(e) {
                return e.libName ? e.globalNameMap.libraries[e.libName] : e.globalNameMap.program;
            }
            Helpers.currentMap = currentMap;
            function mangle(name) {
                var candidate = name.replace(/\W/g, "_");
                if (candidate in cppKeywords)
                    candidate += "_";
                else if (candidate.match(/^\d/))
                    candidate = "_" + candidate;
                return candidate;
            }
            Helpers.mangle = mangle;
            function freshName(usedNames, name) {
                var i = 0;
                var suffix = "";
                while (mangle(name + suffix) in usedNames)
                    suffix = i++;
                return mangle(name + suffix);
            }
            Helpers.freshName = freshName;
            function resolveLocal(env, name, id) {
                if (id in env.localNames)
                    return env.localNames[id];
                var n = freshName(env.usedNames, name);
                env.usedNames[n] = true;
                env.localNames[id] = n;
                return n;
            }
            Helpers.resolveLocal = resolveLocal;
            function resolveLocalDef(env, d) {
                return resolveLocal(env, d.name, d.id);
            }
            Helpers.resolveLocalDef = resolveLocalDef;
            function resolveLocalRef(env, d) {
                return resolveLocal(env, d.name, d.localId);
            }
            Helpers.resolveLocalRef = resolveLocalRef;
            function resolveGlobalLN(env, l, n) {
                if (n in env.globalNameMap.libraries[l])
                    return env.globalNameMap.libraries[l][n];
                else
                    return mangle(n);
            }
            function resolveGlobalL(env, l, n) {
                return mangle(l) + "::" + resolveGlobalLN(env, l, n);
            }
            Helpers.resolveGlobalL = resolveGlobalL;
            function resolveGlobal(e, n) {
                var m = currentMap(e);
                if (n in m)
                    return m[n];
                else
                    return n;
            }
            Helpers.resolveGlobal = resolveGlobal;
            function shouldPromoteToRef(e, t, isByRef) {
                return typeof t == "string" && isByRef;
            }
            Helpers.shouldPromoteToRef = shouldPromoteToRef;
            function resolveStructuredTypeRef(libMap, t) {
                if (typeof t == "string") {
                    return {
                        lib: null,
                        user: false,
                        type: t,
                        args: []
                    };
                }
                else {
                    if (!(t.o || t.g))
                        throw new Error("Unsupported type reference");
                    return {
                        lib: t.l ? libMap[t.l] : "",
                        user: !!t.o,
                        type: t.o || t.g,
                        args: t.a && t.a.length ? t.a.map(function (x) { return resolveStructuredTypeRef(libMap, x); }) : []
                    };
                }
            }
            function resolveTypeRef(libMap, typeRef) {
                var s = typeRef;
                if (s.length && s[0] == "{")
                    return resolveStructuredTypeRef(libMap, JSON.parse(s));
                else
                    return resolveStructuredTypeRef(libMap, s);
            }
            Helpers.resolveTypeRef = resolveTypeRef;
            function defaultValueForType(libMap, t1) {
                var t = resolveTypeRef(libMap, t1);
                if (!t.lib && t.type == "Number")
                    return "0";
                else if (!t.lib && t.type == "Boolean")
                    return "false";
                else if (!t.lib && t.type == "Action")
                    return "NULL";
                else
                    return null;
            }
            Helpers.defaultValueForType = defaultValueForType;
            function toCppType(env, t) {
                var args = t.args.map(function (t) { return toCppType(env, t); });
                var n = t.lib ? resolveGlobalLN(env, t.lib, t.type) : resolveGlobal(env, t.type);
                var r = (t.lib ? mangle(t.lib) + "::" : "") + (t.user ? "user_types::" : "") + n + (args.length ? "<" + args.join(", ") + ">" : "");
                return r;
            }
            function mkType(env, libMap, type) {
                return toCppType(env, resolveTypeRef(libMap, type));
            }
            Helpers.mkType = mkType;
            function mkParam(env, libMap, p) {
                return mkType(env, libMap, p.type) + " " + resolveLocalDef(env, p);
            }
            Helpers.mkParam = mkParam;
            function mkSignature(env, libMap, name, inParams, outParams, isLambda) {
                if (isLambda === void 0) { isLambda = false; }
                if (outParams.length > 1)
                    throw new Error("Not supported (multiple return parameters)");
                var retType = outParams.length ? mkType(env, libMap, outParams[0].type) : "void";
                var args = "(" + inParams.map(function (p) { return mkParam(env, libMap, p); }).join(", ") + ")";
                if (isLambda)
                    return "[=] " + args + " mutable";
                else
                    return retType + " " + name + args;
            }
            Helpers.mkSignature = mkSignature;
            function findTypeDef(env, libMap, inParams, outParams) {
                if (!inParams.length && !outParams.length)
                    return "Action";
                else if (inParams.length == 1 && !outParams.length)
                    return "Action1<" + mkType(env, libMap, inParams[0].type) + ">";
                else
                    return mkSignature(env, libMap, "", inParams, outParams);
            }
            Helpers.findTypeDef = findTypeDef;
            function mkReturn(exprCode) {
                return "return " + exprCode + ";";
            }
            Helpers.mkReturn = mkReturn;
            function isLibrary(e) {
                if (e.nodeType == "singletonRef")
                    return e.libraryName;
                return (e.nodeType == "call" && e.args[0].nodeType == "singletonRef" && e.args[0].name == Helpers.librarySymbol && e.name || null);
            }
            Helpers.isLibrary = isLibrary;
            function isSingletonRef(e) {
                return (e.nodeType == "singletonRef" && e.name);
            }
            Helpers.isSingletonRef = isSingletonRef;
            function isRecordConstructor(name, args) {
                return (name == "create" && args.length == 1 && args[0].nodeType == "call" && args[0].parent == "records" && args[0].args.length == 1 && isSingletonRef(args[0].args[0]) == "records");
            }
            Helpers.isRecordConstructor = isRecordConstructor;
            function isEnumLiteral(e) {
                return (e.nodeType == "stringLiteral" && e.enumValue);
            }
            Helpers.isEnumLiteral = isEnumLiteral;
            function isScopedCall(e) {
                return (e.nodeType == "singletonRef" && e.name == "code" || null);
            }
            Helpers.isScopedCall = isScopedCall;
            function isShim(s) {
                var matches = s.match(/^{shim:([^}]*)}\s*$/);
                if (matches)
                    return matches[1];
                else
                    return null;
            }
            Helpers.isShim = isShim;
            function isShimBody(body) {
                var ret = null;
                body.forEach(function (s) {
                    var shim = s.nodeType == "comment" && isShim(s.text);
                    if (shim || shim === "")
                        ret = shim;
                });
                return ret;
            }
            Helpers.isShimBody = isShimBody;
            function isStringLiteral(x) {
                return x.nodeType == "stringLiteral" && x.value;
            }
            Helpers.isStringLiteral = isStringLiteral;
            function isInvalidRecord(name, args) {
                return (name == "invalid" && args.length == 1 && args[0].nodeType == "call" && args[0].parent == "records" && isSingletonRef(args[0].args[0]) == "records");
            }
            Helpers.isInvalidRecord = isInvalidRecord;
            function isInitialRecordAssignment(locals, expr) {
                return (locals.length == 1 && expr.nodeType == "call" && expr.name == ":=" && expr.args.length == 2 && expr.args[1].nodeType == "call" && isRecordConstructor(expr.args[1].name, expr.args[1].args) && expr.args[0].nodeType == "localRef" && expr.args[0].localId == locals[0].id);
            }
            Helpers.isInitialRecordAssignment = isInitialRecordAssignment;
            function willCompile(f) {
                return isShimBody(f.body) == null;
            }
            Helpers.willCompile = willCompile;
            function mkLibraryRef(x) {
                return {
                    nodeType: "call",
                    id: null,
                    args: [{
                        nodeType: "singletonRef",
                        id: null,
                        name: "♻",
                    }],
                    name: x,
                    parent: null,
                };
            }
            Helpers.mkLibraryRef = mkLibraryRef;
            function mkCodeRef() {
                return {
                    nodeType: "singletonRef",
                    id: null,
                    name: "code"
                };
            }
            Helpers.mkCodeRef = mkCodeRef;
        })(Helpers = Embedded.Helpers || (Embedded.Helpers = {}));
    })(Embedded = TDev.Embedded || (TDev.Embedded = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var Embedded;
    (function (Embedded) {
        var JsonAstVisitor = (function () {
            function JsonAstVisitor() {
            }
            JsonAstVisitor.prototype.visit = function (env, n) {
                switch (n.nodeType) {
                    case "numberLiteral":
                        return this.visitNumberLiteral(env, n.value);
                    case "booleanLiteral":
                        return this.visitBooleanLiteral(env, n.value);
                    case "stringLiteral":
                        return this.visitStringLiteral(env, n.value);
                    case "operator":
                        return this.visitOperator(env, n.op);
                    case "propertyRef":
                        var n9 = n;
                        return this.visitPropertyRef(env, n9.name, n9.parent);
                    case "call":
                        var n10 = n;
                        return this.visitCall(env, n10.name, n10.args, n10.typeArgs, n10.parent, n10.callType);
                    case "singletonRef":
                        return this.visitSingletonRef(env, n.name);
                    case "globalDef":
                        var n13 = n;
                        return this.visitGlobalDef(env, n13.name, n13.type, n13.comment);
                    case "localDef":
                        var n1 = n;
                        return this.visitLocalDef(env, n1.name, n1.id, n1.type, n1.isByRef);
                    case "localRef":
                        var n11 = n;
                        return this.visitLocalRef(env, n11.name, n11.localId);
                    case "exprHolder":
                        var n16 = n;
                        return this.visitExprHolder(env, n16.locals, n16.tree, n16.tokens);
                    case "exprStmt":
                        var ex = n;
                        var tr = ex.expr.tree;
                        switch (tr.nodeType) {
                            case "show":
                                var nshow = tr;
                                return this.visitShow(env, nshow.expr);
                            case "break":
                                return this.visitBreak(env);
                            case "continue":
                                return this.visitContinue(env);
                            case "return":
                                var nret = tr;
                                return this.visitReturn(env, nret.expr);
                            default:
                                return this.visitExprStmt(env, ex.expr);
                        }
                    case "inlineActions":
                        var n8 = n;
                        return this.visitInlineActions(env, n8.expr, n8.actions);
                    case "while":
                        var n3 = n;
                        return this.visitWhile(env, n3.condition, n3.body);
                    case "for":
                        var n4 = n;
                        return this.visitFor(env, n4.index, n4.bound, n4.body);
                    case "comment":
                        return this.visitComment(env, n.text);
                    case "if":
                        var n5 = n;
                        return this.visitIf(env, n5.condition, n5.thenBody, n5.elseBody, n5.isElseIf);
                    case "inlineAction":
                        var n6 = n;
                        return this.visitInlineAction(env, n6.reference, n6.inParameters, n6.outParameters, n6.body);
                    case "action":
                        var n7 = n;
                        return this.visitAction(env, n7.name, n7.id, n7.inParameters, n7.outParameters, n7.body, n7.isPrivate);
                    case "app":
                        return this.visitApp(env, n.decls);
                    case "library":
                        return this.visitLibrary(env, n.scriptName);
                    case "art":
                        var n12 = n;
                        return this.visitArt(env, n12.name, n12.type, n12.url, n12.comment);
                    case "data":
                        var n14 = n;
                        return this.visitData(env, n14.name, n14.type, n14.comment);
                    case "record":
                        var n15 = n;
                        return this.visitRecord(env, n15.name, n15.keys, n15.fields, n15.isExported);
                }
                throw new Error("Unsupported node: " + n.nodeType);
            };
            JsonAstVisitor.prototype.visitNumberLiteral = function (env, v) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitStringLiteral = function (env, v) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitBooleanLiteral = function (env, v) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitOperator = function (env, op) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitPropertyRef = function (env, name, parent) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitCall = function (env, name, args, typeArgs, parent, callType) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitSingletonRef = function (env, name) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitLocalDef = function (env, name, id, type, isByRef) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitLocalRef = function (env, name, id) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitExprHolder = function (env, locals, expr, tokens) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitExprStmt = function (env, expr) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitReturn = function (env, expr) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitShow = function (env, expr) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitBreak = function (env) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitContinue = function (env) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitInlineActions = function (env, expr, actions) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitWhile = function (env, cond, body) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitFor = function (env, index, bound, body) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitComment = function (env, c) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitIf = function (env, cond, thenBranch, elseBranch, isElseIf) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitInlineAction = function (env, reference, inParams, outParams, body) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitAction = function (env, name, id, inParams, outParams, body, isPrivate) {
                return this.visitDecl(env, name);
            };
            JsonAstVisitor.prototype.visitApp = function (env, decls) {
                throw new Error("Not implemented");
            };
            JsonAstVisitor.prototype.visitLibrary = function (env, name) {
                return this.visitDecl(env, name);
            };
            JsonAstVisitor.prototype.visitArt = function (env, name, type, url, comment) {
                return this.visitGlobalDef(env, name, type, comment);
            };
            JsonAstVisitor.prototype.visitData = function (env, name, type, comment) {
                return this.visitGlobalDef(env, name, type, comment);
            };
            JsonAstVisitor.prototype.visitGlobalDef = function (env, name, type, comment) {
                return this.visitDecl(env, name);
            };
            JsonAstVisitor.prototype.visitRecord = function (env, name, keys, fields, isExported) {
                return this.visitDecl(env, name);
            };
            JsonAstVisitor.prototype.visitDecl = function (env, name) {
                throw new Error("Not implemented");
            };
            return JsonAstVisitor;
        })();
        Embedded.JsonAstVisitor = JsonAstVisitor;
    })(Embedded = TDev.Embedded || (TDev.Embedded = {}));
})(TDev || (TDev = {}));
var __extends = this.__extends || function (d, b) {
    for (var p in b) if (b.hasOwnProperty(p)) d[p] = b[p];
    function __() { this.constructor = d; }
    __.prototype = b.prototype;
    d.prototype = new __();
};
var TDev;
(function (TDev) {
    var Embedded;
    (function (Embedded) {
        var H = Embedded.Helpers;
        function assert(x) {
            if (!x)
                throw new Error("Assert failure");
        }
        var Emitter = (function (_super) {
            __extends(Emitter, _super);
            function Emitter(libRef, libs, resolveMap) {
                _super.call(this);
                this.libRef = libRef;
                this.libs = libs;
                this.resolveMap = resolveMap;
                this.prototypes = "";
                this.code = "";
                this.prelude = "";
                this.tPrototypes = "";
                this.tCode = "";
                this.libraryMap = {};
                this.imageLiterals = [];
            }
            Emitter.prototype.visitMany = function (e, ss) {
                var _this = this;
                var code = [];
                ss.forEach(function (s) {
                    code.push(_this.visit(e, s));
                });
                return code.join("\n");
            };
            Emitter.prototype.visitComment = function (env, c) {
                return env.indent + "// " + c.replace("\n", "\n" + env.indent + "// ");
            };
            Emitter.prototype.visitBreak = function (env) {
                return env.indent + "break;";
            };
            Emitter.prototype.visitContinue = function (env) {
                return env.indent + "continue;";
            };
            Emitter.prototype.visitShow = function (env, expr) {
                return env.indent + "serial.print(" + this.visit(env, expr) + ");";
            };
            Emitter.prototype.visitReturn = function (env, expr) {
                return env.indent + H.mkReturn(this.visit(env, expr));
            };
            Emitter.prototype.visitExprStmt = function (env, expr) {
                return env.indent + this.visit(env, expr) + ";";
            };
            Emitter.prototype.visitInlineActions = function (env, expr, actions) {
                var _this = this;
                var map = {};
                expr.locals.forEach(function (l) {
                    map[l.id] = l.name;
                });
                var lambdas = actions.map(function (a) {
                    var n = H.resolveLocal(env, map[a.reference.id], a.reference.id);
                    return (env.indent + H.findTypeDef(env, _this.libraryMap, a.inParameters, a.outParameters) + " " + n + " = " + _this.visitAction(env, "", n, a.inParameters, a.outParameters, a.body, false, true) + ";\n");
                });
                return (lambdas.join("\n") + "\n" + env.indent + this.visit(env, expr.tree) + ";");
            };
            Emitter.prototype.visitExprHolder = function (env, locals, expr) {
                var _this = this;
                if (H.isInitialRecordAssignment(locals, expr))
                    return this.visit(env, locals[0]) + "(new " + H.mkType(env, this.libraryMap, locals[0].type) + "_)";
                var decls = locals.map(function (d) {
                    var decl = _this.visit(env, d);
                    var defaultValue = H.defaultValueForType(_this.libraryMap, d.type);
                    var initialValue = !H.isPromoted(env, d.id) && defaultValue ? " = " + defaultValue : "";
                    return decl + initialValue + ";";
                });
                return decls.join("\n" + env.indent) + (decls.length ? "\n" + env.indent : "") + this.visit(env, expr);
            };
            Emitter.prototype.visitLocalRef = function (env, name, id) {
                var prefix = H.isPromoted(env, id) ? "*" : "";
                return prefix + H.resolveLocal(env, name, id);
            };
            Emitter.prototype.visitLocalDef = function (env, name, id, type, isByRef) {
                var t = H.mkType(env, this.libraryMap, type);
                var l = H.resolveLocal(env, name, id);
                if (H.shouldPromoteToRef(env, type, isByRef)) {
                    H.markPromoted(env, id);
                    return "Ref<" + t + "> " + l;
                }
                else {
                    return t + " " + l;
                }
            };
            Emitter.prototype.visitStringLiteral = function (env, s) {
                return 'touch_develop::mk_string("' + s.replace(/["\\\n\r]/g, function (c) {
                    if (c == '"')
                        return '\\"';
                    if (c == '\\')
                        return '\\\\';
                    if (c == "\n")
                        return '\\n';
                    if (c == "\r")
                        return '\\r';
                }) + '")';
            };
            Emitter.prototype.visitNumberLiteral = function (env, n) {
                return n + "";
            };
            Emitter.prototype.visitBooleanLiteral = function (env, b) {
                return b + "";
            };
            Emitter.prototype.visitWhile = function (env, cond, body) {
                var condCode = this.visit(env, cond);
                var bodyCode = this.visitMany(H.indent(env), body);
                return env.indent + "while (" + condCode + ") {\n" + bodyCode + "\n" + env.indent + "}";
            };
            Emitter.prototype.visitFor = function (env, index, bound, body) {
                var indexCode = this.visit(env, index) + " = 0";
                var testCode = H.resolveLocalDef(env, index) + " < " + this.visit(env, bound);
                var incrCode = "++" + H.resolveLocalDef(env, index);
                var bodyCode = this.visitMany(H.indent(env), body);
                return (env.indent + "for (" + indexCode + "; " + testCode + "; " + incrCode + ") {\n" + bodyCode + "\n" + env.indent + "}");
            };
            Emitter.prototype.visitIf = function (env, cond, thenBranch, elseBranch, isElseIf) {
                var isIfFalse = cond.tree.nodeType == "booleanLiteral" && cond.tree.value === false;
                return [
                    env.indent,
                    isElseIf ? "else " : "",
                    "if (" + this.visit(env, cond) + "){\n",
                    isIfFalse ? "" : this.visitMany(H.indent(env), thenBranch) + "\n",
                    env.indent,
                    "}",
                    elseBranch ? " else {\n" : "",
                    elseBranch ? this.visitMany(H.indent(env), elseBranch) + "\n" : "",
                    elseBranch ? env.indent + "}" : ""
                ].join("");
            };
            Emitter.prototype.resolveCall = function (env, receiver, name) {
                if (!receiver)
                    return null;
                var scoped = H.isScopedCall(receiver);
                if (scoped)
                    return this.resolveCall(env, this.libRef, name);
                var n = H.isLibrary(receiver);
                if (n) {
                    var key = this.resolveMap[n] || n;
                    var lib = this.libs.filter(function (l) { return l.name == key; })[0];
                    var action = lib.decls.filter(function (d) { return d.name == name; })[0];
                    var s = H.isShimBody(action.body);
                    if (s != null) {
                        if (!s.length)
                            throw new Error("Library author: some (compiled) function is trying to call " + name + " " + "which is marked as {shim:}, i.e. for simulator purposes only.\n\n" + "Hint: break on exceptions in the debugger and walk up the call stack to " + "figure out which action it is.");
                        return s;
                    }
                    else if (n in this.resolveMap) {
                        return H.resolveGlobalL(env, this.resolveMap[n], name);
                    }
                    else {
                        return H.resolveGlobal(env, name);
                    }
                }
                return null;
            };
            Emitter.prototype.specialTreatment = function (e, f, actualArgs) {
                var _this = this;
                if (f == "micro_bit::createImage" || f == "micro_bit::showAnimation" || f == "micro_bit::showLeds" || f == "micro_bit::plotLeds") {
                    var x = H.isStringLiteral(actualArgs[0]);
                    if (x === "")
                        x = "0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0\n";
                    if (!x)
                        throw new Error("create image / show animation / plot image takes a string literal only");
                    var r = "literals::bitmap" + this.imageLiterals.length;
                    var otherArgs = actualArgs.splice(1).map(function (x) { return _this.visit(e, x); });
                    var code = f + "(" + r + "_w, " + r + "_h, " + r + (otherArgs.length ? ", " + otherArgs : "") + ")";
                    this.imageLiterals.push(x);
                    return code;
                }
                else {
                    return null;
                }
            };
            Emitter.prototype.safeGet = function (x, f) {
                return x + "->" + f;
            };
            Emitter.prototype.visitCall = function (env, name, args, typeArgs, parent, callType, typeArgument) {
                var _this = this;
                if (typeArgument === void 0) { typeArgument = null; }
                var mkCall = function (f, skipReceiver) {
                    var actualArgs = skipReceiver ? args.slice(1) : args;
                    var s = _this.specialTreatment(env, f, actualArgs);
                    if (s)
                        return s;
                    else {
                        var argsCode = actualArgs.map(function (a) {
                            var k = H.isEnumLiteral(a);
                            if (k)
                                return k + "";
                            else
                                return _this.visit(H.resetPriority(env), a);
                        });
                        var t = typeArgument ? "<" + typeArgument + ">" : "";
                        return f + t + "(" + argsCode.join(", ") + ")";
                    }
                };
                var mkWrap = function (prio) {
                    var needsParentheses = prio > H.priority(env);
                    var wrap = needsParentheses ? function (x) { return "(" + x + ")"; } : function (x) { return x; };
                    return wrap;
                };
                if (parent == "Unfinished Type") {
                    var newTypeArg = typeArgument || H.mkType(env, this.libraryMap, typeArgs[0]);
                    assert(args.length && args[0].nodeType == "call");
                    var call = args[0];
                    return this.visitCall(H.resetPriority(env), call.name, call.args, call.typeArgs, call.parent, call.callType, newTypeArg);
                }
                if (H.isRecordConstructor(name, args)) {
                    var struct_name = "user_types::" + H.resolveGlobal(env, parent) + "_";
                    return "ManagedType<" + struct_name + ">(new " + struct_name + "())";
                }
                if (H.isInvalidRecord(name, args))
                    return "ManagedType<user_types::" + H.resolveGlobal(env, args[0].name) + "_>()";
                if (name == "is invalid" && H.resolveTypeRef(this.libraryMap, parent).user) {
                    return mkWrap(9)(this.visit(H.setPriority(env, 9), args[0]) + ".get() == NULL");
                }
                if (name == "equals" && H.resolveTypeRef(this.libraryMap, parent).user)
                    return mkWrap(9)(this.visit(H.setPriority(env, 9), args[0]) + "==" + this.visit(H.setPriority(env, 9), args[1]));
                var resolvedName = this.resolveCall(H.resetPriority(env), args[0], name);
                if (resolvedName)
                    return mkCall(resolvedName, true);
                else if (name == ":=")
                    return this.visit(H.resetPriority(env), args[0]) + " = " + this.visit(H.resetPriority(env), args[1]);
                else if (args.length && H.isSingletonRef(args[0]) == "data")
                    return "globals::" + H.resolveGlobal(env, name);
                else if (callType == "extension") {
                    var t = H.resolveTypeRef(this.libraryMap, parent);
                    var prefixedName = t.lib ? this.resolveCall(H.resetPriority(env), H.mkLibraryRef(t.lib), name) : this.resolveCall(H.resetPriority(env), H.mkCodeRef(), name);
                    return mkCall(prefixedName, false);
                }
                else if (callType == "field")
                    return this.safeGet(this.visit(H.resetPriority(env), args[0]), H.mangle(name));
                else if (args.length && H.isSingletonRef(args[0]) == "♻")
                    return "";
                else if (args.length && H.isSingletonRef(args[0]))
                    return H.isSingletonRef(args[0]).toLowerCase() + "::" + mkCall(H.mangle(name).toLowerCase(), true);
                else {
                    var t = H.resolveTypeRef(this.libraryMap, parent);
                    var op = H.lookupOperator(t.type.toLowerCase() + "::" + name);
                    if (op) {
                        var wrap = mkWrap(op.prio);
                        var rightPriority = op.right ? op.prio - 1 : op.prio;
                        var leftPriority = op.prio;
                        if (args.length == 2)
                            return wrap(this.visit(H.setPriority(env, leftPriority), args[0]) + " " + op.op + " " + this.visit(H.setPriority(env, rightPriority), args[1]));
                        else {
                            assert(args.length == 1);
                            return wrap(op.op + this.visit(H.setPriority(env, leftPriority), args[0]));
                        }
                    }
                    else {
                        return mkCall(t.type.toLowerCase() + "::" + H.mangle(name), false);
                    }
                }
            };
            Emitter.prototype.visitSingletonRef = function (e, n) {
                if (n == "$skip")
                    return "";
                else
                    return "";
            };
            Emitter.prototype.visitGlobalDef = function (e, name, t, comment) {
                var s = H.isShim(comment);
                if (s !== null)
                    return null;
                var def = comment.match(/{default:([^}]+)}/);
                var x = def ? def[1] : H.defaultValueForType(this.libraryMap, t);
                return e.indent + H.mkType(e, this.libraryMap, t) + " " + H.resolveGlobal(e, name) + (x ? " = " + x : "") + ";";
            };
            Emitter.prototype.visitAction = function (env, name, id, inParams, outParams, body, isPrivate, isLambda) {
                if (isLambda === void 0) { isLambda = false; }
                if (outParams.length > 1)
                    throw new Error("Not supported (multiple return parameters)");
                var env2 = H.indent(env);
                var outParamInitialization = "";
                if (outParams.length > 0) {
                    var defaultValue = H.defaultValueForType(this.libraryMap, outParams[0].type);
                    var initialValue = defaultValue ? " = " + defaultValue : "";
                    outParamInitialization = env2.indent + this.visit(env2, outParams[0]) + initialValue + ";";
                }
                var bodyText = [
                    outParamInitialization,
                    this.visitMany(env2, body),
                    outParams.length ? env2.indent + H.mkReturn(H.resolveLocalDef(env, outParams[0])) : "",
                ].filter(function (x) { return x != ""; }).join("\n");
                var head = H.mkSignature(env, this.libraryMap, H.resolveGlobal(env, name), inParams, outParams, isLambda);
                return (isLambda ? "" : env.indent) + head + " {\n" + bodyText + "\n" + env.indent + "}";
            };
            Emitter.prototype.compileImageLiterals = function (e) {
                if (!this.imageLiterals.length)
                    return "";
                return e.indent + "namespace literals {\n" + this.imageLiterals.map(function (s, n) {
                    var x = 0;
                    var w = 0;
                    var h = 0;
                    var lit = "{ ";
                    for (var i = 0; i < s.length; ++i) {
                        switch (s[i]) {
                            case "0":
                            case "1":
                                lit += s[i] + ", ";
                                x++;
                                break;
                            case " ":
                                break;
                            case "\n":
                                if (w == 0)
                                    w = x;
                                else if (x != w)
                                    throw new Error("Malformed string literal");
                                x = 0;
                                h++;
                                break;
                            default:
                                throw new Error("Malformed string literal");
                        }
                    }
                    h++;
                    lit += "}";
                    var r = "bitmap" + n;
                    return e.indent + "  const int " + r + "_w = " + w + ";\n" + e.indent + "  const int " + r + "_h = " + h + ";\n" + e.indent + "  const uint8_t " + r + "[] = " + lit + ";\n";
                }).join("\n") + e.indent + "}\n\n";
            };
            Emitter.prototype.typeDecl = function (e, r) {
                var _this = this;
                var s = H.isShim(r.comment);
                if (s !== null)
                    return null;
                var n = H.resolveGlobal(e, r.name);
                var fields = r.fields.map(function (f) {
                    var t = H.mkType(e, _this.libraryMap, f.type);
                    return e.indent + "  " + t + " " + H.mangle(f.name) + ";";
                }).join("\n");
                return [
                    e.indent + "struct " + n + "_ {",
                    fields,
                    e.indent + "};",
                ].join("\n");
            };
            Emitter.prototype.typeStub = function (e, r) {
                var n = H.resolveGlobal(e, r.name);
                var s = H.isShim(r.comment);
                if (s === "")
                    return null;
                else if (s !== null)
                    return e.indent + "typedef " + s + " " + n + ";";
                else
                    return [
                        e.indent + "struct " + n + "_;",
                        e.indent + "typedef ManagedType<" + n + "_> " + n + ";",
                    ].join("\n");
            };
            Emitter.prototype.wrapNamespaceIf = function (e, s) {
                if (e.libName != null)
                    return (s.length ? "  namespace " + H.mangle(e.libName) + " {\n" + s + "\n  }" : "");
                else
                    return s;
            };
            Emitter.prototype.wrapNamespaceDecls = function (e, n, s) {
                return (s.length ? e.indent + "namespace " + n + " {\n" + s.join("\n") + "\n" + e.indent + "}" : "");
            };
            Emitter.prototype.visitApp = function (e, decls) {
                var _this = this;
                e = H.indent(e);
                if (e.libName)
                    e = H.indent(e);
                decls.forEach(function (x) {
                    if (x.nodeType == "library") {
                        var l = x;
                        _this.libraryMap[l.id] = l.name;
                    }
                });
                var typeStubs = decls.map(function (f) {
                    var e1 = H.indent(e);
                    if (f.nodeType == "record")
                        return _this.typeStub(e1, f);
                    else
                        return null;
                }).filter(function (x) { return x != null; });
                var typeStubsCode = this.wrapNamespaceDecls(e, "user_types", typeStubs);
                var typeDefs = decls.map(function (f) {
                    var e1 = H.indent(e);
                    if (f.nodeType == "record")
                        return _this.typeDecl(e1, f);
                    else
                        return null;
                }).filter(function (x) { return x != null; });
                var typeDefsCode = this.wrapNamespaceDecls(e, "user_types", typeDefs);
                var globals = decls.map(function (f) {
                    var e1 = H.indent(e);
                    if (f.nodeType == "data")
                        return _this.visit(e1, f);
                    else
                        return null;
                }).filter(function (x) { return x != null; });
                var globalsCode = this.wrapNamespaceDecls(e, "globals", globals);
                var forwardDeclarations = decls.map(function (f) {
                    if (f.nodeType == "action" && H.willCompile(f)) {
                        return e.indent + H.mkSignature(e, _this.libraryMap, H.resolveGlobal(e, f.name), f.inParameters, f.outParameters) + ";";
                    }
                    else {
                        return null;
                    }
                }).filter(function (x) { return x != null; });
                var userFunctions = decls.map(function (d) {
                    if (d.nodeType == "action" && H.willCompile(d)) {
                        return _this.visit(e, d);
                    }
                    else if (d.nodeType == "art" && d.name == "prelude.cpp") {
                        _this.prelude += d.value;
                    }
                    else {
                        return null;
                    }
                    return null;
                }).filter(function (x) { return x != null; });
                this.prototypes = this.wrapNamespaceIf(e, globalsCode + "\n" + forwardDeclarations.join("\n"));
                this.code = this.wrapNamespaceIf(e, this.compileImageLiterals(e) + userFunctions.join("\n"));
                this.tPrototypes = this.wrapNamespaceIf(e, typeStubsCode);
                this.tCode = this.wrapNamespaceIf(e, typeDefsCode);
                return null;
            };
            return Emitter;
        })(Embedded.JsonAstVisitor);
        Embedded.Emitter = Emitter;
    })(Embedded = TDev.Embedded || (TDev.Embedded = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var Embedded;
    (function (Embedded) {
        var H = Embedded.Helpers;
        function extend(e, x) {
            e.push(x);
        }
        function contains(e, x) {
            return e.indexOf(x) >= 0;
        }
        var Lifter = (function (_super) {
            __extends(Lifter, _super);
            function Lifter(env) {
                _super.call(this);
                this.env = env;
                this.as = [];
            }
            Lifter.prototype.visitMany = function (e, ss) {
                var _this = this;
                ss.forEach(function (x) { return _this.visit(e, x); });
            };
            Lifter.prototype.visit = function (env, e) {
                var _this = this;
                if (e.nodeType == "inlineActions") {
                    var e1 = e;
                    var lifted = [];
                    e1.actions.forEach(function (a) {
                        try {
                            _this.visit([], a);
                            _this.as.push(a);
                            lifted.push(a.reference.id);
                            var newName = H.resolveLocal(_this.env, a.reference.name, a.reference.id);
                            a.reference.name = newName;
                        }
                        catch (e) {
                        }
                    });
                    e1.actions = e1.actions.filter(function (a) { return lifted.indexOf(a.reference.id) < 0; });
                    e1.expr.locals = e1.expr.locals.filter(function (l) { return lifted.indexOf(l.id) < 0; });
                    if (e1.actions.length == 0)
                        e.nodeType = "exprStmt";
                }
                else {
                    _super.prototype.visit.call(this, env, e);
                }
            };
            Lifter.prototype.visitExpr = function (env, e) {
            };
            Lifter.prototype.visitExprStmt = function (env, expr) {
                this.visit(env, expr);
            };
            Lifter.prototype.visitExprHolder = function (env, locals, tree, tokens) {
                locals.forEach(function (x) { return extend(env, x.id); });
                tokens.forEach(function (x) {
                    if (x.nodeType == "localRef" && !contains(env, x.localId))
                        throw {};
                });
            };
            Lifter.prototype.visitContinue = function (env) {
            };
            Lifter.prototype.visitReturn = function (env) {
            };
            Lifter.prototype.visitBreak = function (env) {
            };
            Lifter.prototype.visitInlineActions = function (env, e, actions) {
                this.visit(env, e);
                this.visitMany(env, actions);
            };
            Lifter.prototype.visitInlineAction = function (env, r, i, o, body) {
                var e = [];
                i.forEach(function (x) { return extend(e, x.id); });
                o.forEach(function (x) { return extend(e, x.id); });
                this.visitMany(e, body);
            };
            Lifter.prototype.visitWhile = function (env, cond, body) {
                this.visitMany(env, body);
            };
            Lifter.prototype.visitIf = function (env, cond, thenBranch, elseBranch, isElseIf) {
                this.visitMany(env, thenBranch);
                this.visitMany(env, elseBranch || []);
            };
            Lifter.prototype.visitFor = function (env, index, bound, body) {
                extend(env, index.id);
                this.visitMany(env, body);
            };
            Lifter.prototype.visitComment = function (env, c) {
            };
            Lifter.prototype.visitAction = function (env, name, id, inParams, outParams, body, isPrivate) {
                if (H.isShimBody(body) == null) {
                    var e = [];
                    inParams.forEach(function (x) { return extend(e, x.id); });
                    outParams.forEach(function (x) { return extend(e, x.id); });
                    this.visitMany(e, body);
                }
            };
            Lifter.prototype.visitLibrary = function (env, name) {
            };
            Lifter.prototype.visitApp = function (e, decls) {
                this.visitMany(e, decls);
            };
            Lifter.prototype.visitGlobalDef = function (e, n, t) {
            };
            Lifter.prototype.visitRecord = function (e, n, k, f) {
            };
            return Lifter;
        })(Embedded.JsonAstVisitor);
        function lift(e, a) {
            var l = new Lifter(e);
            l.visit([], a);
            var lambdas = l.as.map(function (a) {
                var name = a.reference.name;
                var id = a.reference.id;
                return {
                    nodeType: "action",
                    id: id,
                    name: name,
                    inParameters: a.inParameters,
                    outParameters: a.outParameters,
                    isPrivate: false,
                    isOffline: false,
                    isQuery: false,
                    isTest: false,
                    isAsync: false,
                    description: "",
                    body: a.body
                };
            });
            Array.prototype.push.apply(a.decls, lambdas);
        }
        Embedded.lift = lift;
    })(Embedded = TDev.Embedded || (TDev.Embedded = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var AST;
    (function (AST) {
        var Bytecode;
        (function (Bytecode) {
            var funcInfo;
            var hex;
            var jmpStartAddr;
            var jmpStartIdx;
            var bytecodeStartAddr;
            var bytecodeStartIdx;
            function swapBytes(str) {
                var r = "";
                for (var i = 0; i < str.length; i += 2)
                    r = str[i] + str[i + 1] + r;
                TDev.Util.assert(i == str.length);
                return r;
            }
            function userError(msg) {
                var e = new Error(msg);
                e.bitvmUserError = true;
                throw e;
            }
            function isSetupFor(extInfo) {
                return currentSetup == extInfo.sha;
            }
            Bytecode.isSetupFor = isSetupFor;
            function parseHexBytes(bytes) {
                bytes = bytes.replace(/^[\s:]/, "");
                if (!bytes)
                    return [];
                var m = /^([a-f0-9][a-f0-9])/i.exec(bytes);
                if (m)
                    return [parseInt(m[1], 16)].concat(parseHexBytes(bytes.slice(2)));
                else
                    TDev.Util.oops("bad bytes " + bytes);
            }
            var currentSetup = null;
            function setupFor(extInfo, bytecodeInfo) {
                if (isSetupFor(extInfo))
                    return;
                currentSetup = extInfo.sha;
                var jsinf = bytecodeInfo || TDev.bytecodeInfo;
                hex = jsinf.hex;
                var i = 0;
                var upperAddr = "0000";
                var lastAddr = 0;
                var lastIdx = 0;
                bytecodeStartAddr = 0;
                for (; i < hex.length; ++i) {
                    var m = /:02000004(....)/.exec(hex[i]);
                    if (m) {
                        upperAddr = m[1];
                    }
                    m = /^:..(....)00/.exec(hex[i]);
                    if (m) {
                        var newAddr = parseInt(upperAddr + m[1], 16);
                        if (!bytecodeStartAddr && newAddr >= 0x3C000) {
                            var bytes = parseHexBytes(hex[lastIdx]);
                            if (bytes[0] != 0x10) {
                                bytes.pop();
                                bytes[0] = 0x10;
                                while (bytes.length < 20)
                                    bytes.push(0x00);
                                hex[lastIdx] = hexBytes(bytes);
                            }
                            TDev.Util.assert((bytes[2] & 0xf) == 0);
                            bytecodeStartAddr = lastAddr + 16;
                            bytecodeStartIdx = lastIdx + 1;
                        }
                        lastIdx = i;
                        lastAddr = newAddr;
                    }
                    m = /^:10....000108010842424242010801083ED8E98D/.exec(hex[i]);
                    if (m) {
                        jmpStartAddr = lastAddr;
                        jmpStartIdx = i;
                    }
                }
                if (!jmpStartAddr)
                    TDev.Util.oops("No hex start");
                funcInfo = {};
                var funs = jsinf.functions.concat(extInfo.functions);
                var addEnum = function (enums) { return Object.keys(enums).forEach(function (k) {
                    funcInfo[k] = {
                        name: k,
                        type: "E",
                        args: 0,
                        value: enums[k]
                    };
                }); };
                addEnum(extInfo.enums);
                addEnum(jsinf.enums);
                for (var i = jmpStartIdx + 1; i < hex.length; ++i) {
                    var m = /^:10(....)00(.{16})/.exec(hex[i]);
                    if (!m)
                        continue;
                    var s = hex[i].slice(9);
                    while (s.length >= 8) {
                        var inf = funs.shift();
                        if (!inf)
                            return;
                        funcInfo[inf.name] = inf;
                        inf.value = parseInt(swapBytes(s.slice(0, 8)), 16) & 0xfffffffe;
                        TDev.Util.assert(!!inf.value);
                        s = s.slice(8);
                    }
                }
                TDev.Util.die();
            }
            Bytecode.setupFor = setupFor;
            function isRefKind(k) {
                TDev.Util.assert(k != null);
                TDev.Util.assert(k != AST.api.core.Unknown);
                var isSimple = k == AST.api.core.Number || k == AST.api.core.Boolean;
                return !isSimple;
            }
            function isRefExpr(e) {
                if (typeof e.getLiteral() == "string" && e.enumVal != null)
                    return false;
                if (typeof e.getLiteral() == "number")
                    return false;
                return isRefKind(e.getKind());
            }
            function lookupFunc(name) {
                if (/^uBit\./.test(name))
                    name = name.replace(/^uBit\./, "micro_bit::").replace(/\.(.)/g, function (x, y) { return y.toUpperCase(); });
                return funcInfo[name];
            }
            function lookupFunctionAddr(name) {
                var inf = lookupFunc(name);
                if (inf)
                    return inf.value - bytecodeStartAddr;
                return null;
            }
            Bytecode.lookupFunctionAddr = lookupFunctionAddr;
            function tohex(n) {
                if (n < 0 || n > 0xffff)
                    return ("0x" + n.toString(16)).toLowerCase();
                else
                    return ("0x" + ("000" + n.toString(16)).slice(-4)).toLowerCase();
            }
            Bytecode.tohex = tohex;
            var Location = (function () {
                function Location(index, def) {
                    if (def === void 0) { def = null; }
                    this.index = index;
                    this.def = def;
                    this.isarg = false;
                }
                Location.prototype.toString = function () {
                    var n = "";
                    if (this.def)
                        n += this.def.getName();
                    if (this.isarg)
                        n = "ARG " + n;
                    if (this.isRef())
                        n = "REF " + n;
                    if (this.isByRefLocal())
                        n = "BYREF " + n;
                    return "[" + n + "]";
                };
                Location.prototype.isRef = function () {
                    return this.def && isRefKind(this.def.getKind());
                };
                Location.prototype.refSuff = function () {
                    if (this.isRef())
                        return "Ref";
                    else
                        return "";
                };
                Location.prototype.isByRefLocal = function () {
                    return this.def instanceof AST.LocalDef && this.def.isByRef();
                };
                Location.prototype.emitStoreByRef = function (proc) {
                    TDev.Util.assert(this.def instanceof AST.LocalDef);
                    if (this.isByRefLocal()) {
                        this.emitLoadLocal(proc);
                        proc.emit("pop {r1}");
                        proc.emitCallRaw("bitvm::stloc" + (this.isRef() ? "Ref" : ""));
                    }
                    else {
                        this.emitStore(proc);
                    }
                };
                Location.prototype.asmref = function (proc) {
                    if (this.isarg) {
                        var idx = proc.args.length - this.index - 1;
                        return "[sp, args@" + idx + "] ; " + this.toString();
                    }
                    else {
                        var idx = this.index;
                        return "[sp, locals@" + idx + "] ; " + this.toString();
                    }
                };
                Location.prototype.emitStoreCore = function (proc) {
                    proc.emit("str r0, " + this.asmref(proc));
                };
                Location.prototype.emitStore = function (proc) {
                    if (this.isarg)
                        TDev.Util.oops("store for arg");
                    if (this.def instanceof AST.GlobalDef) {
                        proc.emitInt(this.index);
                        proc.emitCall("bitvm::stglb" + this.refSuff(), 0);
                    }
                    else {
                        TDev.Util.assert(!this.isByRefLocal());
                        if (this.isRef()) {
                            this.emitLoadCore(proc);
                            proc.emitCallRaw("bitvm::decr");
                        }
                        proc.emit("pop {r0}");
                        this.emitStoreCore(proc);
                    }
                };
                Location.prototype.emitLoadCore = function (proc) {
                    proc.emit("ldr r0, " + this.asmref(proc));
                };
                Location.prototype.emitLoadByRef = function (proc) {
                    if (this.isByRefLocal()) {
                        this.emitLoadLocal(proc);
                        proc.emitCallRaw("bitvm::ldloc" + this.refSuff());
                        proc.emit("push {r0}");
                    }
                    else
                        this.emitLoad(proc);
                };
                Location.prototype.emitLoadLocal = function (proc) {
                    if (this.isarg && proc.argsInR5) {
                        TDev.Util.assert(0 <= this.index && this.index < 32);
                        proc.emit("ldr r0, [r5, #4*" + this.index + "]");
                    }
                    else {
                        this.emitLoadCore(proc);
                    }
                };
                Location.prototype.emitLoad = function (proc, direct) {
                    if (direct === void 0) { direct = false; }
                    if (this.def instanceof AST.GlobalDef) {
                        proc.emitInt(this.index);
                        proc.emitCall("bitvm::ldglb" + this.refSuff(), 0);
                    }
                    else {
                        TDev.Util.assert(direct || !this.isByRefLocal());
                        this.emitLoadLocal(proc);
                        proc.emit("push {r0}");
                        if (this.isRef() || this.isByRefLocal()) {
                            proc.emitCallRaw("bitvm::incr");
                        }
                    }
                };
                Location.prototype.emitClrIfRef = function (proc) {
                    TDev.Util.assert(!(this.def instanceof AST.GlobalDef));
                    if (this.isarg && this.isByRefLocal())
                        return;
                    if (this.isRef() || this.isByRefLocal()) {
                        this.emitLoadCore(proc);
                        proc.emitCallRaw("bitvm::decr");
                    }
                };
                return Location;
            })();
            Bytecode.Location = Location;
            var Procedure = (function () {
                function Procedure() {
                    this.numArgs = 0;
                    this.hasReturn = false;
                    this.argsInR5 = false;
                    this.lblNo = 0;
                    this.prebody = "";
                    this.body = "";
                    this.locals = [];
                    this.args = [];
                }
                Procedure.prototype.toString = function () {
                    return this.prebody + this.body;
                };
                Procedure.prototype.mkLocal = function (def) {
                    if (def === void 0) { def = null; }
                    var l = new Location(this.locals.length, def);
                    this.locals.push(l);
                    return l;
                };
                Procedure.prototype.emitClrs = function (omit, inclArgs) {
                    var _this = this;
                    if (inclArgs === void 0) { inclArgs = false; }
                    var lst = this.locals;
                    if (inclArgs)
                        lst = lst.concat(this.args);
                    lst.forEach(function (p) {
                        if (p.def != omit)
                            p.emitClrIfRef(_this);
                    });
                };
                Procedure.prototype.emitCallRaw = function (name) {
                    this.emit("bl " + name + " ; (raw)");
                };
                Procedure.prototype.emitCall = function (name, mask) {
                    var inf = lookupFunc(name);
                    TDev.Util.assert(!!inf, "unimplemented function: " + name);
                    TDev.Util.assert(inf.args <= 4);
                    if (inf.args >= 4)
                        this.emit("pop {r3}");
                    if (inf.args >= 3)
                        this.emit("pop {r2}");
                    if (inf.args >= 2)
                        this.emit("pop {r1}");
                    if (inf.args >= 1)
                        this.emit("pop {r0}");
                    var reglist = [];
                    for (var i = 0; i < 4; ++i) {
                        if (mask & (1 << i))
                            reglist.push("r" + i);
                    }
                    var numMask = reglist.length;
                    if (inf.type == "F" && mask != 0) {
                        reglist.push("r7");
                        this.emit("@stackmark retval");
                    }
                    TDev.Util.assert((mask & ~0xf) == 0);
                    if (reglist.length > 0)
                        this.emit("push {" + reglist.join(",") + "}");
                    this.emit("bl " + name);
                    if (inf.type == "F") {
                        if (mask == 0)
                            this.emit("push {r0}");
                        else {
                            this.emit("str r0, [sp, retval@-1]");
                        }
                    }
                    else if (inf.type == "P") {
                    }
                    else
                        TDev.Util.oops("invalid call type " + inf.type);
                    while (numMask-- > 0) {
                        this.emitCall("bitvm::decr", 0);
                    }
                };
                Procedure.prototype.emitJmp = function (trg, name) {
                    if (name === void 0) { name = "JMP"; }
                    var lbl = "";
                    if (name == "JMPZ") {
                        lbl = this.mkLabel("jmpz");
                        this.emit("pop {r0}");
                        this.emit("cmp r0, #0");
                        this.emit("bne " + lbl);
                    }
                    else if (name == "JMPNZ") {
                        lbl = this.mkLabel("jmpnz");
                        this.emit("pop {r0}");
                        this.emit("cmp r0, #0");
                        this.emit("beq " + lbl);
                    }
                    else if (name == "JMP") {
                    }
                    else {
                        TDev.Util.oops("bad jmp");
                    }
                    this.emit("bb " + trg);
                    if (lbl)
                        this.emitLbl(lbl);
                };
                Procedure.prototype.mkLabel = function (root) {
                    return "." + root + "." + this.seqNo + "." + this.lblNo++;
                };
                Procedure.prototype.emitLbl = function (lbl) {
                    this.emit(lbl + ":");
                };
                Procedure.prototype.emit = function (name) {
                    this.body += asmline(name);
                };
                Procedure.prototype.emitMov = function (v) {
                    TDev.Util.assert(0 <= v && v <= 255);
                    this.emit("movs r0, #" + v);
                };
                Procedure.prototype.emitAdd = function (v) {
                    TDev.Util.assert(0 <= v && v <= 255);
                    this.emit("adds r0, #" + v);
                };
                Procedure.prototype.emitLdPtr = function (lbl, push) {
                    if (push === void 0) { push = false; }
                    TDev.Util.assert(!!lbl);
                    this.emit("movs r0, " + lbl + "@hi   ; ldptr " + lbl);
                    this.emit("lsls r0, r0, #8");
                    this.emit("adds r0, " + lbl + "@lo   ; endldptr");
                    if (push)
                        this.emit("push {r0}");
                };
                Procedure.prototype.emitInt = function (v, keepInR0) {
                    if (keepInR0 === void 0) { keepInR0 = false; }
                    TDev.Util.assert(v != null);
                    var n = Math.floor(v);
                    var isNeg = false;
                    if (n < 0) {
                        isNeg = true;
                        n = -n;
                    }
                    if (n <= 255) {
                        this.emitMov(n);
                    }
                    else if (n <= 0xffff) {
                        this.emitMov((n >> 8) & 0xff);
                        this.emit("lsls r0, r0, #8");
                        this.emitAdd(n & 0xff);
                    }
                    else {
                        this.emitMov((n >> 24) & 0xff);
                        this.emit("lsls r0, r0, #8");
                        this.emitAdd((n >> 16) & 0xff);
                        this.emit("lsls r0, r0, #8");
                        this.emitAdd((n >> 8) & 0xff);
                        this.emit("lsls r0, r0, #8");
                        this.emitAdd((n >> 0) & 0xff);
                    }
                    if (isNeg) {
                        this.emit("neg r0, r0");
                    }
                    if (!keepInR0)
                        this.emit("push {r0}");
                };
                Procedure.prototype.stackEmpty = function () {
                    this.emit("@stackempty locals");
                };
                Procedure.prototype.pushLocals = function () {
                    TDev.Util.assert(this.prebody == "");
                    this.prebody = this.body;
                    this.body = "";
                };
                Procedure.prototype.popLocals = function () {
                    var _this = this;
                    var suff = this.body;
                    this.body = this.prebody;
                    var len = this.locals.length;
                    if (len > 0)
                        this.emit("movs r0, #0");
                    this.locals.forEach(function (l) {
                        _this.emit("push {r0} ; loc");
                    });
                    this.emit("@stackmark locals");
                    this.body += suff;
                    TDev.Util.assert(0 <= len && len < 127);
                    if (len > 0)
                        this.emit("add sp, #4*" + len + " ; pop locals " + len);
                };
                return Procedure;
            })();
            Bytecode.Procedure = Procedure;
            function hexBytes(bytes) {
                var chk = 0;
                var r = ":";
                bytes.forEach(function (b) { return chk += b; });
                bytes.push((-chk) & 0xff);
                bytes.forEach(function (b) { return r += ("0" + b.toString(16)).slice(-2); });
                return r.toUpperCase();
            }
            var Binary = (function () {
                function Binary() {
                    this.procs = [];
                    this.globals = [];
                    this.csource = "";
                    this.strings = {};
                    this.stringsBody = "";
                    this.lblNo = 0;
                }
                Binary.prototype.isDataRecord = function (s) {
                    if (!s)
                        return false;
                    var m = /^:......(..)/.exec(s);
                    TDev.Util.assert(!!m);
                    return m[1] == "00";
                };
                Binary.prototype.patchHex = function (shortForm) {
                    var myhex = hex.slice(0, bytecodeStartIdx);
                    TDev.Util.assert(this.buf.length < 32000);
                    var ptr = 0;
                    function nextLine(buf, addr) {
                        var bytes = [0x10, (addr >> 8) & 0xff, addr & 0xff, 0];
                        for (var j = 0; j < 8; ++j) {
                            bytes.push((buf[ptr] || 0) & 0xff);
                            bytes.push((buf[ptr] || 0) >>> 8);
                            ptr++;
                        }
                        return bytes;
                    }
                    var hd = [0x4207, this.globals.length, bytecodeStartAddr & 0xffff, bytecodeStartAddr >>> 16];
                    var tmp = hexTemplateHash();
                    for (var i = 0; i < 4; ++i)
                        hd.push(parseInt(swapBytes(tmp.slice(i * 4, i * 4 + 4)), 16));
                    myhex[jmpStartIdx] = hexBytes(nextLine(hd, jmpStartAddr));
                    ptr = 0;
                    if (shortForm)
                        myhex = [];
                    var addr = bytecodeStartAddr;
                    var upper = (addr - 16) >> 16;
                    while (ptr < this.buf.length) {
                        if ((addr >> 16) != upper) {
                            upper = addr >> 16;
                            myhex.push(hexBytes([0x02, 0x00, 0x00, 0x04, upper >> 8, upper & 0xff]));
                        }
                        myhex.push(hexBytes(nextLine(this.buf, addr)));
                        addr += 16;
                    }
                    if (!shortForm)
                        hex.slice(bytecodeStartIdx).forEach(function (l) { return myhex.push(l); });
                    return myhex;
                };
                Binary.prototype.addProc = function (proc) {
                    this.procs.push(proc);
                    proc.seqNo = this.procs.length;
                    proc.label = "_" + (proc.action ? proc.action.getName().replace(/[^\w]/g, "") : "inline") + "_" + proc.seqNo;
                };
                Binary.prototype.stringLiteral = function (s) {
                    var r = "\"";
                    for (var i = 0; i < s.length; ++i) {
                        var c = s.charCodeAt(i) & 0xff;
                        var cc = String.fromCharCode(c);
                        if (cc == "\\" || cc == "\"")
                            r += "\\" + cc;
                        else if (cc == "\n")
                            r += "\\n";
                        else if (c <= 0xf)
                            r += "\\x0" + c.toString(16);
                        else if (c < 32 || c > 127)
                            r += "\\x" + c.toString(16);
                        else
                            r += cc;
                    }
                    return r + "\"";
                };
                Binary.prototype.emitLiteral = function (s) {
                    this.stringsBody += s + "\n";
                };
                Binary.prototype.emitString = function (s) {
                    if (this.strings.hasOwnProperty(s))
                        return this.strings[s];
                    var lbl = "_str" + this.lblNo++;
                    this.strings[s] = lbl;
                    this.emitLiteral(".balign 4");
                    this.emitLiteral(lbl + "meta: .short 0xffff, " + s.length);
                    this.emitLiteral(lbl + ": .string " + this.stringLiteral(s));
                    return lbl;
                };
                Binary.prototype.emit = function (s) {
                    this.csource += asmline(s);
                };
                Binary.prototype.serialize = function () {
                    var _this = this;
                    TDev.Util.assert(this.csource == "");
                    this.emit("; start");
                    this.emit(".hex 708E3B92C615A841C49866C975EE5197");
                    this.emit(".hex " + hexTemplateHash() + " ; hex template hash");
                    this.emit(".hex 0000000000000000 ; @SRCHASH@");
                    this.emit(".space 16 ; reserved");
                    this.procs.forEach(function (p) {
                        _this.csource += "\n" + p.body;
                    });
                    this.csource += this.stringsBody;
                    this.emit("_program_end:");
                };
                Binary.prototype.patchSrcHash = function () {
                    var srcSha = TDev.Random.sha256buffer(TDev.Util.stringToUint8Array(TDev.Util.toUTF8(this.csource)));
                    this.csource = this.csource.replace(/\n.*@SRCHASH@\n/, "\n    .hex " + srcSha.slice(0, 16).toUpperCase() + " ; program hash\n");
                };
                Binary.prototype.addSource = function (meta, blob) {
                    var metablob = TDev.Util.stringToUint8Array(TDev.Util.toUTF8(meta));
                    var totallen = metablob.length + blob.length;
                    if (totallen > 40000) {
                        return 0;
                    }
                    this.emit(".balign 16");
                    this.emit(".hex 41140E2FB82FA2BB");
                    this.emit(".short " + metablob.length);
                    this.emit(".short " + blob.length);
                    this.emit(".short 0");
                    this.emit(".short 0");
                    var str = "_stored_program: .string \"";
                    var addblob = function (b) {
                        for (var i = 0; i < b.length; ++i) {
                            var v = b[i] & 0xff;
                            if (v <= 0xf)
                                str += "\\x0" + v.toString(16);
                            else
                                str += "\\x" + v.toString(16);
                        }
                    };
                    addblob(metablob);
                    addblob(blob);
                    str += "\"";
                    this.emit(str);
                    return totallen + 16;
                };
                Binary.extractSource = function (hexfile) {
                    if (!hexfile)
                        return undefined;
                    var metaLen = 0;
                    var textLen = 0;
                    var toGo = 0;
                    var buf;
                    var ptr = 0;
                    hexfile.split(/\r?\n/).forEach(function (ln) {
                        var m = /^:10....0041140E2FB82FA2BB(....)(....)(....)(....)(..)/.exec(ln);
                        if (m) {
                            metaLen = parseInt(swapBytes(m[1]), 16);
                            textLen = parseInt(swapBytes(m[2]), 16);
                            toGo = metaLen + textLen;
                            buf = new Uint8Array(toGo);
                        }
                        else if (toGo > 0) {
                            m = /^:10....00(.*)(..)$/.exec(ln);
                            if (!m)
                                return;
                            var k = m[1];
                            while (toGo > 0 && k.length > 0) {
                                buf[ptr++] = parseInt(k[0] + k[1], 16);
                                k = k.slice(2);
                                toGo--;
                            }
                        }
                    });
                    if (!buf || !(toGo == 0 && ptr == buf.length)) {
                        return undefined;
                    }
                    var bufmeta = new Uint8Array(metaLen);
                    var buftext = new Uint8Array(textLen);
                    for (var i = 0; i < metaLen; ++i)
                        bufmeta[i] = buf[i];
                    for (var i = 0; i < textLen; ++i)
                        buftext[i] = buf[metaLen + i];
                    return {
                        meta: TDev.Util.fromUTF8Bytes(bufmeta),
                        text: buftext
                    };
                };
                Binary.prototype.assemble = function () {
                    var _this = this;
                    AST.Thumb.test();
                    var b = new AST.Thumb.Binary();
                    b.lookupExternalLabel = lookupFunctionAddr;
                    b.emit(this.csource);
                    this.csource = b.getSource(!/peepdbg=1/.test(document.URL));
                    if (b.errors.length > 0) {
                        var userErrors = "";
                        b.errors.forEach(function (e) {
                            var m = /^user(\d+)/.exec(e.scope);
                            if (m) {
                                var no = parseInt(m[1]);
                                var proc = _this.procs.filter(function (p) { return p.seqNo == no; })[0];
                                if (proc && proc.action)
                                    userErrors += TDev.lf("At function {0}:\n", proc.action.getName());
                                else
                                    userErrors += TDev.lf("At inline assembly:\n");
                                userErrors += e.message;
                            }
                        });
                        if (userErrors) {
                            TDev.ModalDialog.showText(userErrors, TDev.lf("errors in inline assembly"));
                        }
                        else {
                            throw new Error(b.errors[0].message);
                        }
                    }
                    else {
                        this.buf = b.buf;
                    }
                };
                return Binary;
            })();
            Bytecode.Binary = Binary;
            var ReachabilityVisitor = (function (_super) {
                __extends(ReachabilityVisitor, _super);
                function ReachabilityVisitor() {
                    _super.apply(this, arguments);
                    this.markShims = false;
                }
                ReachabilityVisitor.prototype.useAction = function (a) {
                    if (a.getShimName() != null) {
                        if (this.markShims || a._compilerInlineBody) {
                            a.visitorState = true;
                        }
                        return;
                    }
                    _super.prototype.useAction.call(this, a);
                };
                return ReachabilityVisitor;
            })(AST.PreCompiler);
            Bytecode.ReachabilityVisitor = ReachabilityVisitor;
            function computeReachableNodes(app, markShims) {
                if (markShims === void 0) { markShims = false; }
                var prev = TDev.Script;
                try {
                    TDev.Script = app;
                    var pre = new ReachabilityVisitor({});
                    pre.markShims = markShims;
                    pre.run(TDev.Script);
                }
                finally {
                    TDev.Script = prev;
                }
            }
            Bytecode.computeReachableNodes = computeReachableNodes;
            var Compiler = (function (_super) {
                __extends(Compiler, _super);
                function Compiler(app) {
                    _super.call(this);
                    this.app = app;
                    this.binary = new Binary();
                    this.numStmts = 1;
                    this.finals = [];
                }
                Compiler.prototype.shouldCompile = function (d) {
                    return d.visitorState === true;
                };
                Compiler.prototype.run = function () {
                    var _this = this;
                    setup();
                    if (AST.TypeChecker.tcApp(this.app) > 0) {
                        TDev.HTML.showProgressNotification(TDev.lf("Your script has errors! Just saving the source."));
                        return;
                    }
                    var prev = TDev.Script;
                    try {
                        TDev.Script = this.app;
                        computeReachableNodes(this.app);
                        this.app.librariesAndThis().forEach(function (l) {
                            if (l.isThis()) {
                                l.resolved.libraries().forEach(function (lr) { return lr.getPublicActions().forEach(function (la) {
                                    la._compilerInfo = la.template;
                                }); });
                            }
                            else {
                                var ress = TDev.Util.toDictionary(l.resolveClauses.stmts, function (r) { return r.formalLib.getName(); });
                                l.resolved.libraries().forEach(function (lr) {
                                    var acts = TDev.Util.toDictionary(ress[lr.getName()].actionBindings.stmts, function (a) { return a.formal.getName(); });
                                    lr.getPublicActions().forEach(function (la) {
                                        if (!acts[la.getName()])
                                            return;
                                        var act = acts[la.getName()].actual;
                                        if (act instanceof AST.LibraryRefAction && act.template)
                                            la._compilerInfo = act.template;
                                        else
                                            la._compilerInfo = act;
                                    });
                                });
                            }
                            _this.prepApp(l.resolved);
                        });
                        this.app.librariesAndThis().forEach(function (l) {
                            _this.compileApp(l.resolved);
                        });
                        while (this.finals.length > 0) {
                            var f = this.finals.shift();
                            f();
                        }
                    }
                    finally {
                        TDev.Script = prev;
                    }
                };
                Compiler.prototype.serialize = function (shortForm, metainfo, blob) {
                    var compiled = false;
                    shortForm = false;
                    if (this.binary.procs.length == 0) {
                        shortForm = true;
                    }
                    else {
                        this.binary.serialize();
                        compiled = true;
                    }
                    var lenSrc = 0;
                    if (metainfo != null && blob != null)
                        lenSrc = this.binary.addSource(metainfo, blob);
                    this.binary.patchSrcHash();
                    var sourceSaved = lenSrc > 0;
                    this.binary.assemble();
                    var res = {
                        data: null,
                        contentType: "application/x-microbit-hex",
                        csource: this.binary.csource,
                        sourceSaved: sourceSaved,
                        compiled: compiled,
                    };
                    if (!this.binary.buf)
                        return res;
                    var hex = this.binary.patchHex(shortForm).join("\r\n") + "\r\n";
                    res.data = hex;
                    return res;
                };
                Compiler.prototype.visitAstNode = function (n) {
                    this.visitChildren(n);
                };
                Compiler.prototype.handleAssignment = function (e) {
                    TDev.Util.assert(e._assignmentInfo.targets.length == 1);
                    var trg = e.args[0];
                    var src = e.args[1];
                    var refSuff = isRefKind(e.args[1].getKind()) ? "Ref" : "";
                    if (trg.referencedRecordField()) {
                        this.dispatch(trg.args[0]);
                        this.emitInt(this.fieldIndex(trg.referencedRecordField()));
                        this.dispatch(src);
                        this.proc.emitCall("bitvm::stfld" + refSuff, 0);
                    }
                    else if (trg.referencedData()) {
                        this.dispatch(src);
                        this.globalIndex(trg.referencedData()).emitStore(this.proc);
                    }
                    else if (trg.referencedLocal()) {
                        this.dispatch(src);
                        this.localIndex(trg.referencedLocal()).emitStoreByRef(this.proc);
                    }
                    else {
                        TDev.Util.oops("bad assignment: " + trg.nodeType());
                    }
                };
                Compiler.prototype.visitBreak = function (b) {
                    this.proc.emitJmp(b.topAffectedStmt._compilerBreakLabel);
                };
                Compiler.prototype.visitContinue = function (b) {
                    this.proc.emitJmp(b.topAffectedStmt._compilerContinueLabel);
                };
                Compiler.prototype.visitReturn = function (r) {
                    if (r.topRetLocal) {
                        this.dispatch(r.args[0]);
                        this.localIndex(r.topRetLocal).emitStore(this.proc);
                    }
                    this.proc.emitJmp(r.topAffectedStmt._compilerBreakLabel);
                };
                Compiler.prototype.getMask = function (args) {
                    TDev.Util.assert(args.length <= 8);
                    var m = 0;
                    args.forEach(function (a, i) {
                        if (isRefExpr(a))
                            m |= (1 << i);
                    });
                    return m;
                };
                Compiler.prototype.emitAsString = function (e) {
                    this.dispatch(e);
                    var kn = e.getKind().getName().toLowerCase();
                    if (kn == "string") {
                    }
                    else if (kn == "number" || kn == "boolean") {
                        this.proc.emitCall(kn + "::to_string", 0);
                    }
                    else {
                        TDev.Util.oops("don't know how to convert " + kn + " to string");
                    }
                };
                Compiler.prototype.emitImageLiteral = function (s) {
                    if (!s)
                        s = "0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0\n0 0 0 0 0\n";
                    var x = 0;
                    var w = 0;
                    var h = 0;
                    var lit = "";
                    for (var i = 0; i < s.length; ++i) {
                        switch (s[i]) {
                            case "0":
                                lit += "0,";
                                x++;
                                break;
                            case "1":
                                lit += "1,";
                                x++;
                                break;
                            case " ": break;
                            case "\n":
                                if (w == 0)
                                    w = x;
                                else if (x != w)
                                    throw new Error("Malformed string literal");
                                x = 0;
                                h++;
                                break;
                            default:
                                throw new Error("Malformed string literal");
                        }
                    }
                    if (x > 0)
                        h++;
                    var lbl = "_img" + this.binary.lblNo++;
                    this.binary.emitLiteral(".balign 4");
                    this.binary.emitLiteral(lbl + ": .short 0xffff");
                    this.binary.emitLiteral("        .short " + w + ", " + h);
                    if (lit.length % 4 != 0)
                        lit += "42";
                    this.binary.emitLiteral("        .byte " + lit);
                    this.proc.emitLdPtr(lbl, true);
                };
                Compiler.prototype.handleActionCall = function (e) {
                    var _this = this;
                    var aa = e.calledExtensionAction() || e.calledAction();
                    var args = e.args.slice(0);
                    if (args[0].getKind() instanceof TDev.ThingSetKind || args[0].referencedLibrary() || (args[0] instanceof AST.ThingRef && args[0].namespaceLibraryName())) {
                        args.shift();
                    }
                    TDev.Util.assert(args.length == aa.getInParameters().length);
                    var a = aa._compilerInfo || aa;
                    TDev.Util.assert(args.length == a.getInParameters().length);
                    if (a != aa) {
                        var params = a.getParameters().slice(-a.getInParameters().length);
                        params.forEach(function (p) {
                            var sv = p.getStringValues();
                            if (!sv)
                                return;
                            var emap = sv.enumMap;
                            if (emap) {
                                var v = emap[args[0].getStringLiteral()];
                                TDev.Util.assert(v != null);
                                args[0].enumVal = v;
                            }
                        });
                    }
                    var shm = a.getShimName();
                    var hasret = !!aa.getOutParameters()[0];
                    if (shm == "TD_NOOP") {
                        TDev.Util.assert(!hasret);
                        return;
                    }
                    if (/^micro_bit::(createImage|createReadOnlyImage|showAnimation|showLeds|plotLeds)$/.test(shm)) {
                        TDev.Util.assert(args[0].getLiteral() != null);
                        this.emitImageLiteral(args[0].getLiteral());
                        args.shift();
                        args.forEach(function (a) { return _this.dispatch(a); });
                        args = [AST.mkLit(0)].concat(args);
                    }
                    else {
                        args.forEach(function (a) { return _this.dispatch(a); });
                    }
                    if (shm == "TD_ID") {
                        TDev.Util.assert(args.length == 1);
                        return;
                    }
                    if (shm != null) {
                        var mask = this.getMask(args);
                        var msg = "{shim:" + shm + "} from " + a.getName();
                        if (!shm)
                            userError("called " + msg + " (with empty {shim:}");
                        var inf = lookupFunc(shm);
                        if (a._compilerInlineBody) {
                            TDev.Util.assert(!inf);
                            funcInfo[shm] = {
                                name: shm,
                                type: hasret ? "F" : "P",
                                args: a.getInParameters().length,
                                idx: 0,
                                value: 0
                            };
                            try {
                                this.proc.emitCall(shm, mask);
                            }
                            finally {
                                delete funcInfo[shm];
                            }
                        }
                        else {
                            if (!inf)
                                userError("shim not found: " + msg);
                            if (!hasret) {
                                if (inf.type != "P")
                                    userError("expecting procedure for " + msg);
                            }
                            else {
                                if (inf.type != "F")
                                    userError("expecting function for " + msg);
                            }
                            if (args.length != inf.args)
                                userError("argument number mismatch: " + args.length + " vs " + inf.args + " in " + msg);
                            this.proc.emitCall(shm, mask);
                        }
                    }
                    else {
                        this.proc.emit("bl " + this.procIndex(a).label);
                        if (args.length > 0) {
                            var len = args.length;
                            TDev.Util.assert(0 <= len && len < 127);
                            this.proc.emit("add sp, #4*" + len);
                        }
                        if (hasret)
                            this.proc.emit("push {r0}");
                    }
                };
                Compiler.prototype.emitLazyOp = function (op, arg0, arg1) {
                    this.dispatch(arg0);
                    var lblEnd = this.proc.mkLabel("lazy");
                    if (op == "and") {
                        this.proc.emitJmp(lblEnd, "JMPZ");
                    }
                    else if (op == "or") {
                        this.proc.emitJmp(lblEnd, "JMPNZ");
                    }
                    else {
                        TDev.Util.die();
                    }
                    this.dispatch(arg1);
                    this.proc.emit("pop {r0}");
                    this.proc.emitLbl(lblEnd);
                    this.proc.emit("push {r0}");
                };
                Compiler.prototype.visitCall = function (e) {
                    var _this = this;
                    var p = e.getCalledProperty();
                    if (p == AST.api.core.AssignmentProp) {
                        this.handleAssignment(e);
                        return;
                    }
                    var emitCall = function (name, args) {
                        args.forEach(function (a) { return _this.dispatch(a); });
                        _this.proc.emitCall(name, _this.getMask(args));
                    };
                    var pkn = p.parentKind.getRoot().getName();
                    if (e.args.length == 1 && p.getName() == "is invalid") {
                        this.dispatch(e.args[0]);
                        this.proc.emitCall("bitvm::is_invalid", this.getMask(e.args));
                    }
                    else if (e.referencedData()) {
                        this.globalIndex(e.referencedData()).emitLoad(this.proc);
                    }
                    else if (e.referencedLibrary()) {
                        this.emitInt(0);
                    }
                    else if (e.calledAction() || e.calledExtensionAction()) {
                        this.handleActionCall(e);
                    }
                    else if (e.args[0] && e.args[0].referencedRecord()) {
                        var rrec = e.args[0].referencedRecord();
                        if (p.getName() == "create") {
                            this.emitInt(rrec._compilerInfo.refsize);
                            this.emitInt(rrec._compilerInfo.size);
                            this.proc.emitCall("record::mk", 0);
                        }
                        else if (p.getName() == "invalid") {
                            this.emitInt(0);
                        }
                        else {
                            TDev.Util.oops("unhandled record operation: " + p.getName());
                        }
                    }
                    else if (e.referencedRecordField()) {
                        this.dispatch(e.args[0]);
                        this.emitInt(this.fieldIndex(e.referencedRecordField()));
                        this.proc.emitCall("bitvm::ldfld" + (isRefKind(e.getKind()) ? "Ref" : ""), 0);
                    }
                    else if (p.parentKind instanceof AST.RecordEntryKind) {
                        if (p.getName() == "equals") {
                            emitCall("number::eq", e.args);
                        }
                        else {
                            TDev.Util.oops("unhandled entry record operation: " + p.getName());
                        }
                    }
                    else if (pkn == "Invalid") {
                        this.emitInt(0);
                    }
                    else if ((e.getKind().getRoot() == AST.api.core.Collection && e.args[0].getCalledProperty() && e.args[0].getCalledProperty().getName() == "Collection of")) {
                        var argK = e.getKind().getParameter(0);
                        if (argK == AST.api.core.String)
                            this.proc.emitInt(3);
                        else if (isRefKind(argK))
                            this.proc.emitInt(1);
                        else
                            this.proc.emitInt(0);
                        this.proc.emitCall("collection::mk", 0);
                    }
                    else if (p == AST.api.core.StringConcatProp) {
                        this.emitAsString(e.args[0]);
                        this.emitAsString(e.args[1]);
                        this.proc.emitCall("string::concat_op", 3);
                    }
                    else if (pkn == "Boolean" && /^(and|or)$/.test(p.getName())) {
                        TDev.Util.assert(e.args.length == 2);
                        this.emitLazyOp(p.getName(), e.args[0], e.args[1]);
                    }
                    else {
                        var args = e.args.slice(0);
                        if (args[0].getThing() instanceof AST.SingletonDef)
                            args.shift();
                        var nm = pkn.toLowerCase() + "::" + TDev.Embedded.Helpers.mangle(p.getName());
                        var inf = lookupFunc(nm);
                        if (!inf) {
                            nm = pkn.toLowerCase() + "::" + p.runtimeName();
                            inf = lookupFunc(nm);
                        }
                        if (nm == "contract::assert") {
                            TDev.Util.assert(typeof args[1].getLiteral() == "string");
                            this.dispatch(args[0]);
                            var lbl = this.binary.emitString(args[1].getLiteral());
                            this.proc.emitLdPtr(lbl, true);
                            this.proc.emitCall(nm, 0);
                            return;
                        }
                        if (inf) {
                            if (e.getKind() == AST.api.core.Nothing) {
                                TDev.Util.assert(inf.type == "P", "expecting procedure for " + nm);
                            }
                            else {
                                TDev.Util.assert(inf.type == "F", "expecting function for " + nm);
                            }
                            TDev.Util.assert(args.length == inf.args, "argument number mismatch: " + args.length + " vs " + inf.args);
                            emitCall(nm, args);
                        }
                        else {
                            TDev.Util.oops("function not found: " + nm);
                        }
                    }
                };
                Compiler.prototype.visitExprHolder = function (eh) {
                    var _this = this;
                    var ai = eh.assignmentInfo();
                    if (ai && ai.definedVars)
                        ai.definedVars.forEach(function (l) {
                            if (l.isByRef()) {
                                var li = _this.localIndex(l);
                                li.emitClrIfRef(_this.proc);
                                _this.proc.emitCallRaw("bitvm::mkloc" + li.refSuff());
                                li.emitStoreCore(_this.proc);
                            }
                        });
                    if (eh.isPlaceholder())
                        this.proc.emit("nop");
                    else
                        this.dispatch(eh.parsed);
                };
                Compiler.prototype.emitInt = function (v, keepInR0) {
                    if (keepInR0 === void 0) { keepInR0 = false; }
                    this.proc.emitInt(v, keepInR0);
                };
                Compiler.prototype.visitLiteral = function (l) {
                    if (l.data === undefined)
                        return;
                    if (typeof l.data == "number") {
                        this.emitInt(l.data);
                    }
                    else if (typeof l.data == "string") {
                        if (l.enumVal != null) {
                            if (/^-?\d+$/.test(l.enumVal)) {
                                this.emitInt(parseInt(l.enumVal));
                            }
                            else {
                                var inf = lookupFunc(l.enumVal);
                                if (!inf)
                                    userError(TDev.lf("unhandled enum value: {0}", l.enumVal));
                                if (inf.type == "E")
                                    this.proc.emitInt(inf.value);
                                else if (inf.type == "F" && inf.args == 0)
                                    this.proc.emitCall(l.enumVal, 0);
                                else
                                    userError(TDev.lf("not valid enum: {0}; is it procedure name?", l.enumVal));
                            }
                        }
                        else if (l.data == "") {
                            this.proc.emitCall("string::mkEmpty", 0);
                        }
                        else {
                            var lbl = this.binary.emitString(l.data);
                            this.proc.emitLdPtr(lbl + "meta", false);
                            this.proc.emitCallRaw("bitvm::stringData");
                            this.proc.emit("push {r0}");
                        }
                    }
                    else if (typeof l.data == "boolean") {
                        this.emitInt(l.data ? 1 : 0);
                    }
                    else {
                        TDev.Util.oops("invalid literal emit " + l.data);
                    }
                };
                Compiler.prototype.emitInlineAction = function (inl) {
                    var _this = this;
                    var inlproc = new Procedure();
                    inlproc.argsInR5 = true;
                    this.binary.addProc(inlproc);
                    var isRef = function (l) { return l.isByRef() || isRefKind(l.getKind()); };
                    var refs = inl.closure.filter(function (l) { return isRef(l); });
                    var flats = inl.closure.filter(function (l) { return !isRef(l); });
                    var caps = refs.concat(flats);
                    this.emitInt(refs.length);
                    this.emitInt(caps.length);
                    this.proc.emitLdPtr(inlproc.label, true);
                    this.proc.emitCall("action::mk", 0);
                    caps.forEach(function (l, i) {
                        _this.emitInt(i);
                        _this.localIndex(l).emitLoad(_this.proc, true);
                        _this.proc.emitCall("bitvm::stclo", 0);
                    });
                    this.finals.push(function () {
                        _this.proc = inlproc;
                        _this.proc.args = caps.map(function (p, i) {
                            var l = new Location(i, p);
                            l.isarg = true;
                            return l;
                        });
                        inl.allLocals.forEach(function (l) {
                            l._lastWriteLocation = null;
                            if (caps.indexOf(l) == -1)
                                _this.proc.mkLocal(l);
                        });
                        _this.proc.emit(".section code");
                        _this.proc.emit(".balign 4");
                        _this.proc.emitLbl(_this.proc.label);
                        _this.proc.emit(".short 0xffff, 0x0000   ; action literal");
                        _this.proc.emit("@stackmark inlfunc");
                        _this.proc.emit("push {r5, lr}");
                        _this.proc.emit("mov r5, r1");
                        _this.proc.pushLocals();
                        inl.inParameters.forEach(function (loc, i) {
                            TDev.Util.assert(i < 2);
                            var l = _this.localIndex(loc, true);
                            _this.proc.emit("push {r" + (i + 2) + "}");
                            l.emitStore(_this.proc);
                        });
                        var ret = _this.proc.mkLabel("inlret");
                        inl._compilerBreakLabel = ret;
                        _this.dispatch(inl.body);
                        _this.proc.emitLbl(ret);
                        _this.proc.emitClrs(null, false);
                        _this.proc.popLocals();
                        _this.proc.emit("pop {r5, pc}");
                        _this.proc.emit("@stackempty inlfunc");
                    });
                };
                Compiler.prototype.visitThingRef = function (t) {
                    var d = t.def;
                    if (d instanceof AST.LocalDef) {
                        if (d._lastWriteLocation instanceof AST.InlineAction) {
                            this.emitInlineAction(d._lastWriteLocation);
                        }
                        else {
                            this.localIndex(d).emitLoadByRef(this.proc);
                        }
                    }
                    else if (d instanceof AST.SingletonDef) {
                        this.emitInt(0);
                    }
                    else {
                        TDev.Util.oops("invalid thing: " + d ? d.nodeType() : "(null)");
                    }
                };
                Compiler.prototype.visitAnyIf = function (i) {
                    var _this = this;
                    if (i.isTopCommentedOut())
                        return;
                    if (!i.branches)
                        return;
                    var afterall = this.proc.mkLabel("afterif");
                    i.branches.forEach(function (b, k) {
                        if (!b.condition) {
                            _this.dispatch(b.body);
                        }
                        else {
                            _this.dispatch(b.condition);
                            var after = _this.proc.mkLabel("else");
                            _this.proc.emitJmp(after, "JMPZ");
                            _this.dispatch(b.body);
                            _this.proc.emitJmp(afterall);
                            _this.proc.emitLbl(after);
                        }
                    });
                    this.proc.emitLbl(afterall);
                };
                Compiler.prototype.globalIndex = function (l) {
                    return this.binary.globals.filter(function (n) { return n.def == l; })[0];
                };
                Compiler.prototype.fieldIndex = function (l) {
                    TDev.Util.assert(l._compilerInfo.idx != null);
                    return l._compilerInfo.idx;
                };
                Compiler.prototype.procIndex = function (a) {
                    return this.binary.procs.filter(function (n) { return n.action == a; })[0];
                };
                Compiler.prototype.localIndex = function (l, noargs) {
                    if (noargs === void 0) { noargs = false; }
                    return this.proc.locals.filter(function (n) { return n.def == l; })[0] || (noargs ? null : this.proc.args.filter(function (n) { return n.def == l; })[0]);
                };
                Compiler.prototype.visitFor = function (f) {
                    var upper = this.proc.mkLocal();
                    this.dispatch(f.upperBound);
                    upper.emitStore(this.proc);
                    var idx = this.localIndex(f.boundLocal);
                    this.proc.emitInt(0);
                    idx.emitStore(this.proc);
                    var top = this.proc.mkLabel("fortop");
                    this.proc.emitLbl(top);
                    var brk = this.proc.mkLabel("forbrk");
                    idx.emitLoad(this.proc);
                    upper.emitLoad(this.proc);
                    this.proc.emitCall("number::lt", 0);
                    this.proc.emitJmp(brk, "JMPZ");
                    var cont = this.proc.mkLabel("forcnt");
                    f._compilerBreakLabel = brk;
                    f._compilerContinueLabel = cont;
                    this.dispatch(f.body);
                    this.proc.emitLbl(cont);
                    idx.emitLoad(this.proc);
                    this.emitInt(1);
                    this.proc.emitCall("number::add", 0);
                    idx.emitStore(this.proc);
                    this.proc.stackEmpty();
                    this.proc.emitJmp(top);
                    this.proc.emitLbl(brk);
                };
                Compiler.prototype.visitForeach = function (f) {
                    TDev.Util.oops("foreach emit");
                };
                Compiler.prototype.visitWhile = function (n) {
                    var top = this.proc.mkLabel("whiletop");
                    this.proc.emitLbl(top);
                    var brk = this.proc.mkLabel("whilebrk");
                    this.dispatch(n.condition);
                    this.proc.emitJmp(brk, "JMPZ");
                    n._compilerBreakLabel = brk;
                    n._compilerContinueLabel = top;
                    this.dispatch(n.body);
                    this.proc.emitJmp(top);
                    this.proc.emitLbl(brk);
                };
                Compiler.prototype.visitInlineActions = function (i) {
                    i.normalActions().forEach(function (a) { return a.name._lastWriteLocation = a; });
                    this.visitExprStmt(i);
                };
                Compiler.prototype.visitExprStmt = function (es) {
                    if (es.isPlaceholder())
                        return;
                    this.dispatch(es.expr);
                    var k = es.expr.parsed.getKind();
                    if (k == AST.api.core.Nothing) {
                        this.proc.stackEmpty();
                    }
                    else {
                        if (isRefKind(k))
                            this.proc.emitCall("bitvm::decr", 0);
                        else
                            this.proc.emit("pop {r0}");
                        this.proc.stackEmpty();
                    }
                };
                Compiler.prototype.visitCodeBlock = function (b) {
                    var _this = this;
                    this.proc.stackEmpty();
                    b.stmts.forEach(function (s) {
                        _this.numStmts++;
                        _this.dispatch(s);
                        _this.proc.stackEmpty();
                    });
                };
                Compiler.prototype.visitAction = function (a) {
                    this.numStmts++;
                    this.proc = this.procIndex(a);
                    if (a.getShimName() != null) {
                        var body = AST.getEmbeddedLangaugeToken(a._compilerInlineBody);
                        TDev.Util.assert(body != null);
                        TDev.Util.assert(body.getStringLiteral() != null);
                        this.proc.emit(body.getStringLiteral());
                        this.proc.emit("@stackempty func");
                        this.proc.emit("@scope");
                        return;
                    }
                    var ret = this.proc.mkLabel("actret");
                    a._compilerBreakLabel = ret;
                    this.dispatch(a.body);
                    this.proc.emitLbl(ret);
                    this.proc.stackEmpty();
                    var retl = a.getOutParameters()[0];
                    this.proc.emitClrs(retl ? retl.local : null, true);
                    if (retl) {
                        var li = this.localIndex(retl.local);
                        TDev.Util.assert(!li.isByRefLocal());
                        li.emitLoadCore(this.proc);
                    }
                    this.proc.popLocals();
                    this.proc.emit("pop {pc}");
                    this.proc.emit("@stackempty func");
                };
                Compiler.prototype.visitGlobalDef = function (g) {
                    var x = new Location(this.binary.globals.length, g);
                    this.binary.globals.push(x);
                };
                Compiler.prototype.visitLibraryRef = function (l) {
                };
                Compiler.prototype.visitRecordDef = function (r) {
                    TDev.Util.assert(r.recordType == 1 /* Object */);
                    var refs = r.getFields().filter(function (f) { return isRefKind(f.dataKind); });
                    var flats = r.getFields().filter(function (f) { return !isRefKind(f.dataKind); });
                    r._compilerInfo = { size: refs.length + flats.length, refsize: refs.length };
                    refs.concat(flats).forEach(function (f, i) {
                        f._compilerInfo = { idx: i };
                    });
                };
                Compiler.prototype.prepAction = function (a) {
                    var _this = this;
                    var p = new Procedure();
                    this.proc = p;
                    p.action = a;
                    this.binary.addProc(p);
                    var shimname = a.getShimName();
                    if (shimname != null) {
                        TDev.Util.assert(!!a._compilerInlineBody);
                        this.proc.label = shimname;
                        this.proc.emit(".section code");
                        this.proc.emit(".balign 4");
                        this.proc.emitLbl(this.proc.label);
                        this.proc.emit("@scope user" + p.seqNo);
                        this.proc.emit("@stackmark func");
                        return;
                    }
                    var inparms = a.getInParameters().map(function (p) { return p.local; });
                    this.proc.args = inparms.map(function (p, i) {
                        var l = new Location(i, p);
                        l.isarg = true;
                        return l;
                    });
                    this.proc.emit(".section code");
                    this.proc.emitLbl(this.proc.label);
                    this.proc.emit("@stackmark func");
                    this.proc.emit("@stackmark args");
                    this.proc.emit("push {lr}");
                    this.proc.pushLocals();
                    var copyArgIntoLocal = function (loc) {
                        if (!loc)
                            return;
                        var idx = inparms.indexOf(loc);
                        if (idx >= 0) {
                            var curr = _this.localIndex(loc, true);
                            if (!curr) {
                                var l = _this.proc.mkLocal(loc);
                                if (loc.isByRef()) {
                                    _this.proc.emitCallRaw("bitvm::mkloc" + l.refSuff());
                                    l.emitStoreCore(_this.proc);
                                }
                                _this.proc.args[idx].emitLoadLocal(_this.proc);
                                _this.proc.emit("push {r0}");
                                l.emitStoreByRef(_this.proc);
                            }
                        }
                    };
                    AST.visitStmts(a.body, function (s) {
                        if (s instanceof AST.ExprStmt) {
                            var ai = s.expr.assignmentInfo();
                            if (ai) {
                                ai.targets.forEach(function (t) { return copyArgIntoLocal(t.referencedLocal()); });
                            }
                        }
                    });
                    a.allLocals.forEach(function (l) {
                        l._lastWriteLocation = null;
                        if (inparms.indexOf(l) == -1)
                            _this.proc.mkLocal(l);
                    });
                };
                Compiler.prototype.dump = function (lst) {
                    var _this = this;
                    lst.forEach(function (t) {
                        if (_this.shouldCompile(t))
                            _this.dispatch(t);
                    });
                };
                Compiler.prototype.prepApp = function (a) {
                    var _this = this;
                    this.actions(a).forEach(function (a) {
                        if (!_this.shouldCompile(a))
                            return;
                        _this.prepAction(a);
                    });
                    this.dump(a.libraries());
                    this.dump(a.variables());
                    this.dump(a.resources());
                    this.dump(a.records());
                };
                Compiler.prototype.actions = function (a) {
                    var res = a.allActions().filter(function (a) { return !a.isActionTypeDef(); });
                    AST.App.orderThings(res);
                    return res;
                };
                Compiler.prototype.compileApp = function (a) {
                    this.dump(this.actions(a));
                };
                Compiler.prototype.visitApp = function (a) {
                    TDev.Util.oops("");
                };
                Compiler.prototype.visitComment = function (c) {
                };
                Compiler.prototype.visitStmt = function (s) {
                    TDev.Util.oops("unhandled stmt: " + s.nodeType());
                };
                return Compiler;
            })(AST.NodeVisitor);
            Bytecode.Compiler = Compiler;
            function lintThumb(act, asm) {
                setup();
                var shimname = act.getShimName();
                var b = new AST.Thumb.Binary();
                if (/{shim:/.test(act.getDescription()))
                    b.pushError(TDev.lf("use {asm:{0}} with app->thumb, not {shim:{0}}", shimname));
                if (lookupFunc(shimname))
                    b.pushError(TDev.lf("{asm:{0}} already defined in runtime", shimname));
                if (!/^\w+$/.test(shimname))
                    b.pushError(TDev.lf("invalid characters in shim name: {asm:{0}}", shimname));
                if (act.getInParameters().length > 4)
                    b.pushError(TDev.lf("inline shims support only up to 4 arguments"));
                if (b.errors.length > 0)
                    return b.errors;
                var code = ".section code\n" + "@stackmark func\n" + shimname + ":\n" + "@scope user\n" + asm + "\n" + "@stackempty func\n" + "@scope\n";
                b.lookupExternalLabel = lookupFunctionAddr;
                b.throwOnError = false;
                b.inlineMode = true;
                b.emit(code);
                return b.errors;
            }
            AST.TypeChecker.lintThumb = lintThumb;
            function asmline(s) {
                if (!/(^\s)|(:$)/.test(s))
                    s = "    " + s;
                return s + "\n";
            }
            function hexTemplateHash() {
                var sha = currentSetup ? currentSetup.slice(0, 16) : "";
                while (sha.length < 16)
                    sha += "0";
                return sha.toUpperCase();
            }
            function emptyExtInfo() {
                return {
                    enums: {},
                    functions: [],
                    errors: "",
                    sha: "",
                    compileData: "",
                    hasExtension: false,
                };
            }
            function setup() {
                if (currentSetup == null)
                    setupFor(emptyExtInfo(), null);
            }
            function parseExpr(e) {
                e = e.trim();
                e = e.replace(/^\(/, "");
                e = e.replace(/\)$/, "");
                e = e.trim();
                if (/^-/.test(e) && parseExpr(e.slice(1)) != null)
                    return -parseExpr(e.slice(1));
                if (/^0x[0-9a-f]+$/i.exec(e))
                    return parseInt(e.slice(2), 16);
                if (/^0b[01]+$/i.exec(e))
                    return parseInt(e.slice(2), 2);
                if (/^0\d+$/i.exec(e))
                    return parseInt(e, 8);
                if (/^\d+$/i.exec(e))
                    return parseInt(e, 10);
                return null;
            }
            function getExtensionInfo(app) {
                var res = emptyExtInfo();
                var fileRepl = {};
                var pointersInc = "";
                var includesInc = "";
                var totalConfig = {
                    dependencies: {},
                    config: {},
                };
                var thisErrors = "";
                var err = function (s) { return thisErrors += "   " + s + "\n"; };
                var cfginc = "";
                function parseCpp(src) {
                    res.hasExtension = true;
                    var currNs = "";
                    src.split(/\r?\n/).forEach(function (ln) {
                        var m = /^\s*namespace\s+(\w+)/.exec(ln);
                        if (m) {
                            if (currNs)
                                err("more than one namespace declaration not supported");
                            currNs = m[1];
                            return;
                        }
                        m = /^\s*GLUE\s+(\w+)([\*\&]*\s+[\*\&]*)(\w+)\s*\(([^\(\)]*)\)\s*(;\s*$|\{|$)/.exec(ln);
                        if (m) {
                            if (!currNs)
                                err("missing namespace declaration before GLUE");
                            var retTp = (m[1] + m[2]).replace(/\s+/g, "");
                            var funName = m[3];
                            var args = m[4];
                            var numArgs = 0;
                            if (args.trim())
                                numArgs = args.replace(/[^,]/g, "").length + 1;
                            var fi = {
                                name: currNs + "::" + funName,
                                type: retTp == "void" ? "P" : "F",
                                args: numArgs,
                                value: null
                            };
                            res.functions.push(fi);
                            pointersInc += "(uint32_t)(void*)::" + fi.name + ",\n";
                            return;
                        }
                        if (/^\s*GLUE\s+/.test(ln)) {
                            err("invalid GLUE line: " + ln);
                            return;
                        }
                        ln = ln.replace(/\/\/.*/, "");
                        var isEnum = false;
                        m = /^\s*#define\s+(\w+)\s+(.*)/.exec(ln);
                        if (!m) {
                            m = /^\s*(\w+)\s*=\s*(.*)/.exec(ln);
                            isEnum = true;
                        }
                        if (m) {
                            var num = m[2];
                            num = num.replace(/\/\/.*/, "");
                            num = num.replace(/\/\*.*/, "");
                            num = num.trim();
                            if (isEnum)
                                num = num.replace(/,$/, "");
                            var val = parseExpr(num);
                            var nm = m[1];
                            if (isEnum)
                                nm = currNs + "::" + nm;
                            if (val != null) {
                                res.enums[nm] = val;
                                return;
                            }
                        }
                    });
                    if (!currNs)
                        err("missing namespace declaration");
                    includesInc += "#include \"" + currNs + ".cpp\"\n";
                    fileRepl["/generated/" + currNs + ".cpp"] = src;
                }
                function parseJson(src) {
                    var parsed = TDev.RT.JsonParser.parse(src, err);
                    if (!parsed)
                        return;
                    var json = parsed.value();
                    if (!json)
                        return;
                    res.hasExtension = true;
                    if (json.dependencies)
                        TDev.Util.jsonCopyFrom(totalConfig.dependencies, json.dependencies);
                    if (json.config)
                        Object.keys(json.config).forEach(function (k) {
                            if (!/^\w+$/.test(k))
                                err(TDev.lf("invalid config variable: {0}", k));
                            cfginc += "#undef " + k + "\n";
                            if (!/^\w+$/.test(json.config[k]))
                                err(TDev.lf("invalid config value: {0}: {1}", k, json.config[k]));
                            cfginc += "#define " + k + " " + json.config[k] + "\n";
                        });
                }
                function isUsed(a) {
                    if (a.visitorState)
                        return true;
                    var l = a;
                    if (l.template && l.template.visitorState)
                        return true;
                    return false;
                }
                if (app) {
                    computeReachableNodes(app, true);
                    app.librariesAndThis().forEach(function (l) {
                        if (!l.isThis() && !l.getPublicActions().some(isUsed)) {
                            TDev.Util.log("skip library " + l.getName());
                            return;
                        }
                        thisErrors = "";
                        l.resolved.resources().forEach(function (r) {
                            if (r.getName() != "glue.cpp" && r.getName() != "glue.json")
                                return;
                            var src = r.stringResourceValue();
                            if (src == null) {
                                err(TDev.lf("'{0}' isn't a string resource", r.getName()));
                                return;
                            }
                            if (r.getName() == "glue.cpp")
                                parseCpp(src);
                            else
                                parseJson(src);
                        });
                        if (thisErrors) {
                            res.errors += TDev.lf("Library {0}:\n", l.getName()) + thisErrors;
                        }
                    });
                }
                if (res.errors)
                    return res;
                if (cfginc)
                    fileRepl["/generated/extconfig.h"] = cfginc;
                fileRepl["/generated/extpointers.inc"] = pointersInc;
                fileRepl["/generated/extensions.inc"] = includesInc;
                var creq = {
                    config: "ws",
                    tag: TDev.Cloud.config.microbitGitTag,
                    replaceFiles: fileRepl,
                    dependencies: totalConfig.dependencies,
                };
                var reqData = TDev.Util.toUTF8(JSON.stringify(creq));
                res.sha = TDev.Random.sha256buffer(TDev.Util.stringToUint8Array(reqData));
                res.compileData = TDev.Util.base64Encode(reqData);
                return res;
            }
            Bytecode.getExtensionInfo = getExtensionInfo;
        })(Bytecode = AST.Bytecode || (AST.Bytecode = {}));
    })(AST = TDev.AST || (TDev.AST = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var AST;
    (function (AST) {
        var Thumb;
        (function (Thumb) {
            var badNameError = emitErr("opcode name doesn't match", "<name>");
            var Instruction = (function () {
                function Instruction(format, opcode, mask) {
                    this.opcode = opcode;
                    this.mask = mask;
                    TDev.Util.assert((opcode & mask) == opcode);
                    this.code = format.replace(/\s+/g, " ");
                    this.friendlyFmt = format.replace(/\$\w+/g, function (m) {
                        if (encoders[m])
                            return encoders[m].pretty;
                        return m;
                    });
                    var words = tokenize(format);
                    this.name = words[0];
                    this.args = words.slice(1);
                }
                Instruction.prototype.emit = function (ln) {
                    var tokens = ln.words;
                    if (tokens[0] != this.name)
                        return badNameError;
                    var r = this.opcode;
                    var j = 1;
                    var stack = 0;
                    var numArgs = [];
                    for (var i = 0; i < this.args.length; ++i) {
                        var formal = this.args[i];
                        var actual = tokens[j++];
                        if (/^\$/.test(formal)) {
                            var enc = encoders[formal];
                            var v = null;
                            if (enc.isRegister) {
                                v = registerNo(actual);
                                if (v == null)
                                    return emitErr("expecting register name", actual);
                            }
                            else if (enc.isImmediate) {
                                actual = actual.replace(/^#/, "");
                                v = ln.bin.parseOneInt(actual);
                                if (v == null) {
                                    return emitErr("expecting number", actual);
                                }
                                else {
                                    if (this.opcode == 0xb000)
                                        stack = -(v / 4);
                                    else if (this.opcode == 0xb080)
                                        stack = (v / 4);
                                }
                            }
                            else if (enc.isRegList) {
                                if (actual != "{")
                                    return emitErr("expecting {", actual);
                                v = 0;
                                while (tokens[j] != "}") {
                                    actual = tokens[j++];
                                    if (!actual)
                                        return emitErr("expecting }", tokens[j - 2]);
                                    var no = registerNo(actual);
                                    if (no == null)
                                        return emitErr("expecting register name", actual);
                                    if (v & (1 << no))
                                        return emitErr("duplicate register name", actual);
                                    v |= (1 << no);
                                    if (this.opcode == 0xb400)
                                        stack++;
                                    else if (this.opcode == 0xbc00)
                                        stack--;
                                    if (tokens[j] == ",")
                                        j++;
                                }
                                actual = tokens[j++];
                            }
                            else if (enc.isLabel) {
                                actual = actual.replace(/^#/, "");
                                if (/^[+-]?\d+$/.test(actual)) {
                                    v = parseInt(actual, 10);
                                }
                                else {
                                    v = ln.bin.getRelativeLabel(actual);
                                    if (v == null) {
                                        if (ln.bin.finalEmit)
                                            return emitErr("unknown label", actual);
                                        else
                                            v = 8;
                                    }
                                }
                            }
                            else {
                                TDev.Util.die();
                            }
                            if (v == null)
                                return emitErr("didn't understand it", actual);
                            if (this.name == "bl" || this.name == "bb") {
                                if (tokens[j])
                                    return emitErr("trailing tokens", tokens[j]);
                                return this.emitBl(v, actual);
                            }
                            numArgs.push(v);
                            v = enc.encode(v);
                            if (v == null)
                                return emitErr("argument out of range or mis-aligned", actual);
                            TDev.Util.assert((r & v) == 0);
                            r |= v;
                        }
                        else if (formal == actual) {
                        }
                        else {
                            return emitErr("expecting " + formal, actual);
                        }
                    }
                    if (tokens[j])
                        return emitErr("trailing tokens", tokens[j]);
                    return {
                        stack: stack,
                        opcode: r,
                        numArgs: numArgs,
                    };
                };
                Instruction.prototype.emitBl = function (v, actual) {
                    if (v % 2)
                        return emitErr("uneven BL?", actual);
                    var off = v / 2;
                    TDev.Util.assert(off != null);
                    if ((off | 0) != off || !(-128 * 1024 <= off && off <= 128 * 1024))
                        return emitErr("jump out of range", actual);
                    var imm11 = off & 0x7ff;
                    var imm10 = (off >> 11) & 0x3ff;
                    return {
                        opcode: (off & 0xf0000000) ? (0xf400 | imm10) : (0xf000 | imm10),
                        opcode2: (0xf800 | imm11),
                        stack: 0,
                        numArgs: [v],
                    };
                };
                Instruction.prototype.toString = function () {
                    return this.friendlyFmt;
                };
                return Instruction;
            })();
            var Line = (function () {
                function Line(bin, text) {
                    this.bin = bin;
                    this.text = text;
                }
                Line.prototype.getOpExt = function () {
                    return this.instruction ? this.instruction.code : "";
                };
                Line.prototype.getOp = function () {
                    return this.instruction ? this.instruction.name : "";
                };
                Line.prototype.singleReg = function () {
                    TDev.Util.assert(this.getOp() == "push" || this.getOp() == "pop");
                    var k = 0;
                    var ret = -1;
                    var v = this.numArgs[0];
                    while (v > 0) {
                        if (v & 1) {
                            if (ret == -1)
                                ret = k;
                            else
                                ret = -2;
                        }
                        v >>= 1;
                        k++;
                    }
                    if (ret >= 0)
                        return ret;
                    else
                        return -1;
                };
                Line.prototype.preservesReg = function (n) {
                    if (this.getOpExt() == "movs $r5, $i0" && this.numArgs[0] != n)
                        return true;
                    return false;
                };
                Line.prototype.clobbersReg = function (n) {
                    if (this.getOp() == "pop" && this.numArgs[0] & (1 << n))
                        return true;
                    return false;
                };
                Line.prototype.update = function (s) {
                    this.bin.peepOps++;
                    s = s.replace(/^\s*/, "");
                    if (!s)
                        this.bin.peepDel++;
                    if (s)
                        s += "      ";
                    s = "    " + s;
                    this.text = s + "; WAS: " + this.text.trim();
                    this.instruction = null;
                    this.numArgs = null;
                    this.words = tokenize(s) || [];
                    if (this.words.length == 0)
                        this.type = "empty";
                };
                return Line;
            })();
            var Binary = (function () {
                function Binary() {
                    this.checkStack = true;
                    this.inlineMode = false;
                    this.currLineNo = 0;
                    this.scope = "";
                    this.errors = [];
                    this.labels = {};
                    this.stackpointers = {};
                    this.stack = 0;
                    this.peepOps = 0;
                    this.peepDel = 0;
                    this.stats = "";
                    this.throwOnError = false;
                    this.disablePeepHole = false;
                    this.currLine = new Line(this, "<start>");
                    this.currLine.lineNo = 0;
                }
                Binary.prototype.emitShort = function (op) {
                    TDev.Util.assert(0 <= op && op <= 0xffff);
                    this.buf.push(op);
                };
                Binary.prototype.location = function () {
                    return this.buf.length * 2;
                };
                Binary.prototype.parseOneInt = function (s) {
                    if (!s)
                        return null;
                    var mul = 1;
                    while (m = /^([^\*]*)\*(.*)$/.exec(s)) {
                        var tmp = this.parseOneInt(m[1]);
                        if (tmp == null)
                            return null;
                        mul *= tmp;
                        s = m[2];
                    }
                    if (/^-/.test(s)) {
                        mul *= -1;
                        s = s.slice(1);
                    }
                    var v = null;
                    var m = /^0x([a-f0-9]+)$/i.exec(s);
                    if (m)
                        v = parseInt(m[1], 16);
                    m = /^0b([01]+)$/i.exec(s);
                    if (m)
                        v = parseInt(m[1], 2);
                    m = /^(\d+)$/i.exec(s);
                    if (m)
                        v = parseInt(m[1], 10);
                    m = /^(\w+)@(-?\d+)$/.exec(s);
                    if (m) {
                        if (mul != 1)
                            this.directiveError(TDev.lf("multiplication not supported with saved stacks"));
                        if (this.stackpointers.hasOwnProperty(m[1]))
                            v = 4 * (this.stack - this.stackpointers[m[1]] + parseInt(m[2]));
                        else
                            this.directiveError(TDev.lf("saved stack not found"));
                    }
                    m = /^(.*)@(hi|lo)$/.exec(s);
                    if (m && this.looksLikeLabel(m[1])) {
                        v = this.lookupLabel(m[1], true);
                        if (v != null) {
                            v >>= 1;
                            if (0 <= v && v <= 0xffff) {
                                if (m[2] == "hi")
                                    v = (v >> 8) & 0xff;
                                else if (m[2] == "lo")
                                    v = v & 0xff;
                                else
                                    TDev.Util.die();
                            }
                            else {
                                this.directiveError(TDev.lf("@hi/lo out of range"));
                                v = null;
                            }
                        }
                    }
                    if (v == null && this.looksLikeLabel(s)) {
                        v = this.lookupLabel(s, true);
                        v += this.baseOffset;
                    }
                    if (v == null || isNaN(v))
                        return null;
                    return v * mul;
                };
                Binary.prototype.looksLikeLabel = function (name) {
                    if (/^(r\d|pc|sp|lr)$/i.test(name))
                        return false;
                    return /^[\.a-zA-Z_][\.\w+]*$/.test(name);
                };
                Binary.prototype.scopedName = function (name) {
                    if (name[0] == "." && this.scope)
                        return this.scope + "$" + name;
                    else
                        return name;
                };
                Binary.prototype.lookupLabel = function (name, direct) {
                    if (direct === void 0) { direct = false; }
                    var v = null;
                    var scoped = this.scopedName(name);
                    if (this.labels.hasOwnProperty(scoped))
                        v = this.labels[scoped];
                    else if (this.lookupExternalLabel)
                        v = this.lookupExternalLabel(name);
                    if (v == null && direct) {
                        if (this.finalEmit)
                            this.directiveError(TDev.lf("unknown label: {0}", name));
                        else
                            v = 42;
                    }
                    return v;
                };
                Binary.prototype.getRelativeLabel = function (s) {
                    var l = this.lookupLabel(s);
                    if (l == null)
                        return null;
                    return l - (this.location() + 4);
                };
                Binary.prototype.align = function (n) {
                    TDev.Util.assert(n == 2 || n == 4 || n == 8 || n == 16);
                    while (this.location() % n != 0)
                        this.emitShort(0);
                };
                Binary.prototype.pushError = function (msg, hints) {
                    if (hints === void 0) { hints = ""; }
                    var err = {
                        scope: this.scope,
                        message: TDev.lf("  -> Line {2} ('{1}'), error: {0}\n{3}", msg, this.currLine.text, this.currLine.lineNo, hints),
                        lineNo: this.currLine.lineNo,
                        line: this.currLine.text,
                        coremsg: msg,
                        hints: hints
                    };
                    this.errors.push(err);
                    if (this.throwOnError)
                        throw new Error(err.message);
                };
                Binary.prototype.directiveError = function (msg) {
                    this.pushError(msg);
                };
                Binary.prototype.emitString = function (l) {
                    function byteAt(s, i) {
                        return (s.charCodeAt(i) || 0) & 0xff;
                    }
                    var m = /^\s*([\w\.]+\s*:\s*)?.\w+\s+(".*")\s*$/.exec(l);
                    var s;
                    if (!m || null == (s = parseString(m[2]))) {
                        this.directiveError(TDev.lf("expecting string"));
                    }
                    else {
                        this.align(2);
                        for (var i = 0; i < s.length + 1; i += 2) {
                            this.emitShort((byteAt(s, i + 1) << 8) | byteAt(s, i));
                        }
                    }
                };
                Binary.prototype.parseNumber = function (words) {
                    var v = this.parseOneInt(words.shift());
                    if (v == null)
                        return null;
                    return v;
                };
                Binary.prototype.parseNumbers = function (words) {
                    words = words.slice(1);
                    var nums = [];
                    while (true) {
                        var n = this.parseNumber(words);
                        if (n == null) {
                            this.directiveError(TDev.lf("cannot parse number at '{0}'", words[0]));
                            break;
                        }
                        else
                            nums.push(n);
                        if (words[0] == ",") {
                            words.shift();
                            if (words[0] == null)
                                break;
                        }
                        else if (words[0] == null) {
                            break;
                        }
                        else {
                            this.directiveError(TDev.lf("expecting number, got '{0}'", words[0]));
                            break;
                        }
                    }
                    return nums;
                };
                Binary.prototype.emitSpace = function (words) {
                    var nums = this.parseNumbers(words);
                    if (nums.length == 1)
                        nums.push(0);
                    if (nums.length != 2)
                        this.directiveError(TDev.lf("expecting one or two numbers"));
                    else if (nums[0] % 2 != 0)
                        this.directiveError(TDev.lf("only even space supported"));
                    else {
                        var f = nums[1] & 0xff;
                        f = f | (f << 8);
                        for (var i = 0; i < nums[0]; i += 2)
                            this.emitShort(f);
                    }
                };
                Binary.prototype.emitBytes = function (words) {
                    var nums = this.parseNumbers(words);
                    if (nums.length % 2 != 0) {
                        this.directiveError(".bytes needs an even number of arguments");
                        nums.push(0);
                    }
                    for (var i = 0; i < nums.length; i += 2) {
                        var n0 = nums[i];
                        var n1 = nums[i + 1];
                        if (0 <= n0 && n1 <= 0xff && 0 <= n1 && n0 <= 0xff)
                            this.emitShort((n0 & 0xff) | ((n1 & 0xff) << 8));
                        else
                            this.directiveError(TDev.lf("expecting uint8"));
                    }
                };
                Binary.prototype.emitHex = function (words) {
                    var _this = this;
                    words.slice(1).forEach(function (w) {
                        if (w == ",")
                            return;
                        if (w.length % 4 != 0)
                            _this.directiveError(".hex needs an even number of bytes");
                        else if (!/^[a-f0-9]+$/i.test(w))
                            _this.directiveError(".hex needs a hex number");
                        else
                            for (var i = 0; i < w.length; i += 4) {
                                var n = parseInt(w.slice(i, i + 4), 16);
                                n = ((n & 0xff) << 8) | ((n >> 8) & 0xff);
                                _this.emitShort(n);
                            }
                    });
                };
                Binary.prototype.handleDirective = function (l) {
                    var _this = this;
                    var words = l.words;
                    var expectOne = function () {
                        if (words.length != 2)
                            _this.directiveError(TDev.lf("expecting one argument"));
                    };
                    var num0;
                    switch (words[0]) {
                        case ".ascii":
                        case ".asciz":
                        case ".string":
                            this.emitString(l.text);
                            break;
                        case ".align":
                            expectOne();
                            num0 = this.parseOneInt(words[1]);
                            if (num0 != null) {
                                if (num0 == 0)
                                    return;
                                if (num0 <= 4) {
                                    this.align(1 << num0);
                                }
                                else {
                                    this.directiveError(TDev.lf("expecting 1, 2, 3 or 4 (for 2, 4, 8, or 16 byte alignment)"));
                                }
                            }
                            else
                                this.directiveError(TDev.lf("expecting number"));
                            break;
                        case ".balign":
                            expectOne();
                            num0 = this.parseOneInt(words[1]);
                            if (num0 != null) {
                                if (num0 == 1)
                                    return;
                                if (num0 == 2 || num0 == 4 || num0 == 8 || num0 == 16) {
                                    this.align(num0);
                                }
                                else {
                                    this.directiveError(TDev.lf("expecting 2, 4, 8, or 16"));
                                }
                            }
                            else
                                this.directiveError(TDev.lf("expecting number"));
                            break;
                        case ".byte":
                            this.emitBytes(words);
                            break;
                        case ".hex":
                            this.emitHex(words);
                            break;
                        case ".hword":
                        case ".short":
                        case ".2bytes":
                            this.parseNumbers(words).forEach(function (n) {
                                if (-0x8000 <= n && n <= 0xffff)
                                    _this.emitShort(n & 0xffff);
                                else
                                    _this.directiveError(TDev.lf("expecting int16"));
                            });
                            break;
                        case ".word":
                        case ".4bytes":
                            this.parseNumbers(words).forEach(function (n) {
                                if (-0x80000000 <= n && n <= 0xffffffff) {
                                    _this.emitShort(n & 0xffff);
                                    _this.emitShort((n >> 16) & 0xffff);
                                }
                                else {
                                    _this.directiveError(TDev.lf("expecting int32"));
                                }
                            });
                            break;
                        case ".skip":
                        case ".space":
                            this.emitSpace(words);
                            break;
                        case "@stackmark":
                            expectOne();
                            this.stackpointers[words[1]] = this.stack;
                            break;
                        case "@stackempty":
                            if (this.stackpointers[words[1]] == null)
                                this.directiveError(TDev.lf("no such saved stack"));
                            else if (this.stackpointers[words[1]] != this.stack)
                                this.directiveError(TDev.lf("stack mismatch"));
                            break;
                        case "@scope":
                            this.scope = words[1] || "";
                            this.currLineNo = this.scope ? 0 : this.realCurrLineNo;
                            break;
                        case ".section":
                        case ".global":
                            this.stackpointers = {};
                            this.stack = 0;
                            break;
                        case ".file":
                        case ".text":
                        case ".cpu":
                        case ".fpu":
                        case ".eabi_attribute":
                        case ".code":
                        case ".thumb_func":
                        case ".type":
                            break;
                        case "@":
                            break;
                        default:
                            if (/^\.cfi_/.test(words[0])) {
                            }
                            else {
                                this.directiveError(TDev.lf("unknown directive"));
                            }
                            break;
                    }
                };
                Binary.prototype.handleInstruction = function (ln) {
                    var getIns = function (n) { return instructions.hasOwnProperty(n) ? instructions[n] : []; };
                    var ins = ln.instruction ? [ln.instruction] : getIns(ln.words[0]);
                    for (var i = 0; i < ins.length; ++i) {
                        var op = ins[i].emit(ln);
                        if (!op.error) {
                            this.stack += op.stack;
                            if (this.checkStack && this.stack < 0)
                                this.pushError(TDev.lf("stack underflow"));
                            this.emitShort(op.opcode);
                            if (op.opcode2 != null)
                                this.emitShort(op.opcode2);
                            ln.instruction = ins[i];
                            ln.numArgs = op.numArgs;
                            return;
                        }
                    }
                    var w0 = ln.words[0].toLowerCase().replace(/s$/, "").replace(/[^a-z]/g, "");
                    var hints = "";
                    var possibilities = getIns(w0).concat(getIns(w0 + "s"));
                    if (possibilities.length > 0) {
                        possibilities.forEach(function (i) {
                            var err = i.emit(ln);
                            hints += TDev.lf("   Maybe: {0} ({1} at '{2}')\n", i.toString(), err.error, err.errorAt);
                        });
                    }
                    this.pushError(TDev.lf("assembly error"), hints);
                };
                Binary.prototype.mkLine = function (tx) {
                    var l = new Line(this, tx);
                    l.scope = this.scope;
                    l.lineNo = this.currLineNo;
                    this.lines.push(l);
                    return l;
                };
                Binary.prototype.prepLines = function (text) {
                    var _this = this;
                    this.currLineNo = 0;
                    this.realCurrLineNo = 0;
                    this.lines = [];
                    text.split(/\r?\n/).forEach(function (tx) {
                        if (_this.errors.length > 10)
                            return;
                        _this.currLineNo++;
                        _this.realCurrLineNo++;
                        var l = _this.mkLine(tx);
                        var words = tokenize(l.text) || [];
                        l.words = words;
                        var m = /^([\.\w]+):$/.exec(words[0]);
                        if (m) {
                            l.type = "label";
                            l.text = m[1] + ":";
                            l.words = [m[1]];
                            if (words.length > 1) {
                                words.shift();
                                l = _this.mkLine(tx.replace(/^[^:]*:/, ""));
                                l.words = words;
                            }
                            else {
                                return;
                            }
                        }
                        if (/^[\.@]/.test(l.words[0])) {
                            l.type = "directive";
                            if (l.words[0] == "@scope")
                                _this.handleDirective(l);
                        }
                        else {
                            if (l.words.length == 0)
                                l.type = "empty";
                            else
                                l.type = "instruction";
                        }
                    });
                };
                Binary.prototype.iterLines = function () {
                    var _this = this;
                    this.stack = 0;
                    this.buf = [];
                    this.lines.forEach(function (l) {
                        if (_this.errors.length > 10)
                            return;
                        _this.currLine = l;
                        if (l.words.length == 0)
                            return;
                        if (l.type == "label") {
                            var lblname = _this.scopedName(l.words[0]);
                            if (_this.finalEmit) {
                                var curr = _this.labels[lblname];
                                if (curr == null)
                                    TDev.Util.die();
                                TDev.Util.assert(_this.errors.length > 0 || curr == _this.location());
                            }
                            else {
                                if (_this.labels.hasOwnProperty(lblname))
                                    _this.directiveError(TDev.lf("label redefinition"));
                                else if (_this.inlineMode && /^_/.test(lblname))
                                    _this.directiveError(TDev.lf("labels starting with '_' are reserved for the compiler"));
                                else
                                    _this.labels[lblname] = _this.location();
                            }
                        }
                        else if (l.type == "directive") {
                            _this.handleDirective(l);
                        }
                        else if (l.type == "instruction") {
                            _this.handleInstruction(l);
                        }
                        else if (l.type == "empty") {
                        }
                        else {
                            TDev.Util.die();
                        }
                    });
                };
                Binary.prototype.getSource = function (clean) {
                    var _this = this;
                    var lenTotal = this.buf ? this.buf.length * 2 : 0;
                    var lenThumb = this.labels["_program_end"] || lenTotal;
                    var res = TDev.Util.fmt("; thumb size: {0} bytes; src size {1} bytes\n", lenThumb, lenTotal - lenThumb) + TDev.Util.fmt("; assembly: {0} lines\n", this.lines.length) + this.stats + "\n\n";
                    var pastEnd = false;
                    this.lines.forEach(function (ln, i) {
                        if (pastEnd)
                            return;
                        if (ln.type == "label" && ln.words[0] == "_program_end")
                            pastEnd = true;
                        var text = ln.text;
                        if (clean) {
                            if (ln.words[0] == "@stackempty" && _this.lines[i - 1].text == ln.text)
                                return;
                            text = text.replace(/; WAS: .*/, "");
                            if (!text.trim())
                                return;
                        }
                        res += text + "\n";
                    });
                    return res;
                };
                Binary.prototype.peepHole = function () {
                    var lb11 = encoders["$lb11"];
                    var lb = encoders["$lb"];
                    var mylines = this.lines.filter(function (l) { return l.type != "empty"; });
                    for (var i = 0; i < mylines.length; ++i) {
                        var ln = mylines[i];
                        if (/^user/.test(ln.scope))
                            continue;
                        var lnNext = mylines[i + 1];
                        if (!lnNext)
                            continue;
                        var lnNext2 = mylines[i + 2];
                        if (ln.type == "instruction") {
                            var lnop = ln.getOp();
                            var isSkipBranch = false;
                            if (lnop == "bne" || lnop == "beq") {
                                if (lnNext.getOp() == "b" && ln.numArgs[0] == 0)
                                    isSkipBranch = true;
                                if (lnNext.getOp() == "bb" && ln.numArgs[0] == 2)
                                    isSkipBranch = true;
                            }
                            if (lnop == "bb" && lb11.encode(ln.numArgs[0]) != null) {
                                ln.update("b " + ln.words[1]);
                            }
                            else if (lnop == "bne" && isSkipBranch && lb.encode(lnNext.numArgs[0]) != null) {
                                ln.update("beq " + lnNext.words[1]);
                                lnNext.update("");
                            }
                            else if (lnop == "beq" && isSkipBranch && lb.encode(lnNext.numArgs[0]) != null) {
                                ln.update("bne " + lnNext.words[1]);
                                lnNext.update("");
                            }
                            else if (lnop == "push" && lnNext.getOp() == "pop" && ln.numArgs[0] == lnNext.numArgs[0]) {
                                TDev.Util.assert(ln.numArgs[0] > 0);
                                ln.update("");
                                lnNext.update("");
                            }
                            else if (lnop == "push" && lnNext.getOp() == "pop" && ln.words.length == 4 && lnNext.words.length == 4) {
                                TDev.Util.assert(ln.words[1] == "{");
                                ln.update("mov " + lnNext.words[2] + ", " + ln.words[2]);
                                lnNext.update("");
                            }
                            else if (lnNext2 && ln.getOpExt() == "movs $r5, $i0" && lnNext.getOpExt() == "mov $r0, $r1" && ln.numArgs[0] == lnNext.numArgs[1] && lnNext2.clobbersReg(ln.numArgs[0])) {
                                ln.update("movs r" + lnNext.numArgs[0] + ", #" + ln.numArgs[1]);
                                lnNext.update("");
                            }
                            else if (lnop == "pop" && ln.singleReg() >= 0 && lnNext.getOp() == "push" && ln.singleReg() == lnNext.singleReg()) {
                                ln.update("ldr r" + ln.singleReg() + ", [sp, #0]");
                                lnNext.update("");
                            }
                            else if (lnNext2 && lnop == "push" && ln.singleReg() >= 0 && lnNext.preservesReg(ln.singleReg()) && lnNext2.getOp() == "pop" && ln.singleReg() == lnNext2.singleReg()) {
                                ln.update("");
                                lnNext2.update("");
                            }
                        }
                    }
                };
                Binary.prototype.peepPass = function () {
                    if (this.disablePeepHole)
                        return;
                    this.peepOps = 0;
                    this.peepDel = 0;
                    this.peepHole();
                    this.throwOnError = true;
                    this.finalEmit = false;
                    this.labels = {};
                    this.iterLines();
                    TDev.Util.assert(!this.checkStack || this.stack == 0);
                    this.finalEmit = true;
                    this.iterLines();
                    this.stats += TDev.Util.fmt("; peep hole pass: {0} instructions removed and {1} updated\n", this.peepDel, this.peepOps - this.peepDel);
                };
                Binary.prototype.emit = function (text) {
                    init();
                    TDev.Util.assert(this.buf == null);
                    this.prepLines(text);
                    if (this.errors.length > 0)
                        return;
                    this.labels = {};
                    this.iterLines();
                    if (this.checkStack && this.stack != 0)
                        this.directiveError(TDev.lf("stack misaligned at the end of the file"));
                    if (this.errors.length > 0)
                        return;
                    this.finalEmit = true;
                    this.iterLines();
                    if (this.errors.length > 0)
                        return;
                    for (var i = 0; i < 5; ++i) {
                        this.peepPass();
                        if (this.peepOps == 0)
                            break;
                    }
                };
                return Binary;
            })();
            Thumb.Binary = Binary;
            function registerNo(actual) {
                if (!actual)
                    return null;
                actual = actual.toLowerCase();
                switch (actual) {
                    case "pc":
                        actual = "r15";
                        break;
                    case "lr":
                        actual = "r14";
                        break;
                    case "sp":
                        actual = "r13";
                        break;
                }
                var m = /^r(\d+)$/.exec(actual);
                if (m) {
                    var r = parseInt(m[1], 10);
                    if (0 <= r && r < 16)
                        return r;
                }
                return null;
            }
            var instructions;
            var encoders;
            function tokenize(line) {
                line = line.replace(/[\[\]\!\{\},]/g, function (m) { return " " + m + " "; });
                var words = line.split(/\s/).filter(function (s) { return !!s; });
                if (!words[0])
                    return null;
                if (/^;/.test(words[0]))
                    return null;
                for (var i = 1; i < words.length; ++i) {
                    if (/^;/.test(words[i]))
                        return words.slice(0, i);
                }
                return words;
            }
            function init() {
                if (instructions)
                    return;
                encoders = {};
                var addEnc = function (n, p, e) {
                    var ee = {
                        name: n,
                        pretty: p,
                        encode: e,
                        isRegister: /^\$r\d/.test(n),
                        isImmediate: /^\$i\d/.test(n),
                        isRegList: /^\$rl\d/.test(n),
                        isLabel: /^\$l[a-z]/.test(n),
                    };
                    encoders[n] = ee;
                    return ee;
                };
                var inrange = function (max, v, e) {
                    if (Math.floor(v) != v)
                        return null;
                    if (v < 0)
                        return null;
                    if (v > max)
                        return null;
                    return e;
                };
                addEnc("$r0", "R0-7", function (v) { return inrange(7, v, v); });
                addEnc("$r1", "R0-7", function (v) { return inrange(7, v, v << 3); });
                addEnc("$r2", "R0-15", function (v) { return inrange(15, v, (v & 7) | ((v & 8) << 4)); });
                addEnc("$r3", "R0-15", function (v) { return inrange(15, v, v << 3); });
                addEnc("$r4", "R0-7", function (v) { return inrange(7, v, v << 6); });
                addEnc("$r5", "R0-7", function (v) { return inrange(7, v, v << 8); });
                addEnc("$i0", "#0-255", function (v) { return inrange(255, v, v); });
                addEnc("$i1", "#0-1020", function (v) { return inrange(255, v / 4, v >> 2); });
                addEnc("$i2", "#0-510", function (v) { return inrange(127, v / 4, v >> 2); });
                addEnc("$i3", "#0-7", function (v) { return inrange(7, v, v << 6); });
                addEnc("$i4", "#0-31", function (v) { return inrange(31, v, v << 6); });
                addEnc("$i5", "#0-124", function (v) { return inrange(31, v / 4, (v >> 2) << 6); });
                addEnc("$i6", "#1-32", function (v) { return v == 0 ? null : v == 32 ? 0 : inrange(31, v, v << 6); });
                addEnc("$i7", "#0-62", function (v) { return inrange(31, v / 2, (v >> 1) << 6); });
                addEnc("$rl0", "{R0-7,...}", function (v) { return inrange(255, v, v); });
                addEnc("$rl1", "{LR,R0-7,...}", function (v) { return (v & 0x4000) ? inrange(255, (v & ~0x4000), 0x100 | (v & 0xff)) : inrange(255, v, v); });
                addEnc("$rl2", "{PC,R0-7,...}", function (v) { return (v & 0x8000) ? inrange(255, (v & ~0x8000), 0x100 | (v & 0xff)) : inrange(255, v, v); });
                var inrangeSigned = function (max, v, e) {
                    if (Math.floor(v) != v)
                        return null;
                    if (v < -(max + 1))
                        return null;
                    if (v > max)
                        return null;
                    var mask = (max << 1) | 1;
                    return e & mask;
                };
                addEnc("$la", "LABEL", function (v) { return inrange(255, v / 4, v >> 2); });
                addEnc("$lb", "LABEL", function (v) { return inrangeSigned(127, v / 2, v >> 1); });
                addEnc("$lb11", "LABEL", function (v) { return inrangeSigned(1023, v / 2, v >> 1); });
                instructions = {};
                var add = function (name, code, mask) {
                    var ins = new Instruction(name, code, mask);
                    if (!instructions.hasOwnProperty(ins.name))
                        instructions[ins.name] = [];
                    instructions[ins.name].push(ins);
                };
                add("adcs  $r0, $r1", 0x4140, 0xffc0);
                add("add   $r2, $r3", 0x4400, 0xff00);
                add("add   $r5, pc, $i1", 0xa000, 0xf800);
                add("add   $r5, sp, $i1", 0xa800, 0xf800);
                add("add   sp, $i2", 0xb000, 0xff80);
                add("adds  $r0, $r1, $i3", 0x1c00, 0xfe00);
                add("adds  $r0, $r1, $r4", 0x1800, 0xfe00);
                add("adds  $r5, $i0", 0x3000, 0xf800);
                add("adr   $r5, $la", 0xa000, 0xf800);
                add("ands  $r0, $r1", 0x4000, 0xffc0);
                add("asrs  $r0, $r1", 0x4100, 0xffc0);
                add("asrs  $r0, $r1, $i6", 0x1000, 0xf800);
                add("bics  $r0, $r1", 0x4380, 0xffc0);
                add("bkpt  $i0", 0xbe00, 0xff00);
                add("blx   $r3", 0x4780, 0xff87);
                add("bx    $r3", 0x4700, 0xff80);
                add("cmn   $r0, $r1", 0x42c0, 0xffc0);
                add("cmp   $r0, $r1", 0x4280, 0xffc0);
                add("cmp   $r2, $r3", 0x4500, 0xff00);
                add("cmp   $r5, $i0", 0x2800, 0xf800);
                add("eors  $r0, $r1", 0x4040, 0xffc0);
                add("ldmia $r5!, $rl0", 0xc800, 0xf800);
                add("ldmia $r5, $rl0", 0xc800, 0xf800);
                add("ldr   $r0, [$r1, $i5]", 0x6800, 0xf800);
                add("ldr   $r0, [$r1, $r4]", 0x5800, 0xfe00);
                add("ldr   $r5, [pc, $i1]", 0x4800, 0xf800);
                add("ldr   $r5, [sp, $i1]", 0x9800, 0xf800);
                add("ldrb  $r0, [$r1, $i4]", 0x7800, 0xf800);
                add("ldrb  $r0, [$r1, $r4]", 0x5c00, 0xfe00);
                add("ldrh  $r0, [$r1, $i7]", 0x8800, 0xf800);
                add("ldrh  $r0, [$r1, $r4]", 0x5a00, 0xfe00);
                add("ldrsb $r0, [$r1, $r4]", 0x5600, 0xfe00);
                add("ldrsh $r0, [$r1, $r4]", 0x5e00, 0xfe00);
                add("lsls  $r0, $r1", 0x4080, 0xffc0);
                add("lsls  $r0, $r1, $i4", 0x0000, 0xf800);
                add("lsrs  $r0, $r1", 0x40c0, 0xffc0);
                add("lsrs  $r0, $r1, $i6", 0x0800, 0xf800);
                add("mov   $r0, $r1", 0x4600, 0xffc0);
                add("movs  $r0, $r1", 0x0000, 0xffc0);
                add("movs  $r5, $i0", 0x2000, 0xf800);
                add("muls  $r0, $r1", 0x4340, 0xffc0);
                add("mvns  $r0, $r1", 0x43c0, 0xffc0);
                add("negs  $r0, $r1", 0x4240, 0xffc0);
                add("nop", 0x46c0, 0xffff);
                add("orrs  $r0, $r1", 0x4300, 0xffc0);
                add("pop   $rl2", 0xbc00, 0xfe00);
                add("push  $rl1", 0xb400, 0xfe00);
                add("rev   $r0, $r1", 0xba00, 0xffc0);
                add("rev16 $r0, $r1", 0xba40, 0xffc0);
                add("revsh $r0, $r1", 0xbac0, 0xffc0);
                add("rors  $r0, $r1", 0x41c0, 0xffc0);
                add("sbcs  $r0, $r1", 0x4180, 0xffc0);
                add("sev", 0xbf40, 0xffff);
                add("stmia $r5!, $rl0", 0xc000, 0xf800);
                add("str   $r0, [$r1, $i5]", 0x6000, 0xf800);
                add("str   $r0, [$r1, $r4]", 0x5000, 0xfe00);
                add("str   $r5, [sp, $i1]", 0x9000, 0xf800);
                add("strb  $r0, [$r1, $i4]", 0x7000, 0xf800);
                add("strb  $r0, [$r1, $r4]", 0x5400, 0xfe00);
                add("strh  $r0, [$r1, $i7]", 0x8000, 0xf800);
                add("strh  $r0, [$r1, $r4]", 0x5200, 0xfe00);
                add("sub   sp, $i2", 0xb080, 0xff80);
                add("subs  $r0, $r1, $i3", 0x1e00, 0xfe00);
                add("subs  $r0, $r1, $r4", 0x1a00, 0xfe00);
                add("subs  $r5, $i0", 0x3800, 0xf800);
                add("svc   $i0", 0xdf00, 0xff00);
                add("sxtb  $r0, $r1", 0xb240, 0xffc0);
                add("sxth  $r0, $r1", 0xb200, 0xffc0);
                add("tst   $r0, $r1", 0x4200, 0xffc0);
                add("udf   $i0", 0xde00, 0xff00);
                add("uxtb  $r0, $r1", 0xb2c0, 0xffc0);
                add("uxth  $r0, $r1", 0xb280, 0xffc0);
                add("wfe", 0xbf20, 0xffff);
                add("wfi", 0xbf30, 0xffff);
                add("yield", 0xbf10, 0xffff);
                add("cpsid i", 0xb672, 0xffff);
                add("cpsie i", 0xb662, 0xffff);
                add("beq   $lb", 0xd000, 0xff00);
                add("bne   $lb", 0xd100, 0xff00);
                add("bcs   $lb", 0xd200, 0xff00);
                add("bcc   $lb", 0xd300, 0xff00);
                add("bmi   $lb", 0xd400, 0xff00);
                add("bpl   $lb", 0xd500, 0xff00);
                add("bvs   $lb", 0xd600, 0xff00);
                add("bvc   $lb", 0xd700, 0xff00);
                add("bhi   $lb", 0xd800, 0xff00);
                add("bls   $lb", 0xd900, 0xff00);
                add("bge   $lb", 0xda00, 0xff00);
                add("blt   $lb", 0xdb00, 0xff00);
                add("bgt   $lb", 0xdc00, 0xff00);
                add("ble   $lb", 0xdd00, 0xff00);
                add("bhs   $lb", 0xd200, 0xff00);
                add("blo   $lb", 0xd300, 0xff00);
                add("b     $lb11", 0xe000, 0xf800);
                add("bal   $lb11", 0xe000, 0xf800);
                add("bl    $lb", 0xf000, 0xf800);
                add("bb    $lb", 0xe000, 0xf800);
            }
            function parseString(s) {
                var toks = AST.Lexer.tokenize(s);
                if (toks.length != 2 || toks[0].category != 3 /* String */ || toks[1].category != 7 /* EOF */)
                    return null;
                return toks[0].data;
            }
            function emitErr(msg, tok) {
                return {
                    stack: null,
                    opcode: null,
                    error: msg,
                    errorAt: tok
                };
            }
            function testOne(op, code) {
                var b = new Binary();
                b.checkStack = false;
                b.emit(op);
                TDev.Util.assert(b.buf[0] == code);
            }
            Thumb.testOne = testOne;
            function expectError(asm) {
                var b = new Binary();
                b.emit(asm);
                if (b.errors.length == 0) {
                    TDev.Util.oops("ASMTEST: expecting error for: " + asm);
                }
            }
            function tohex(n) {
                if (n < 0 || n > 0xffff)
                    return ("0x" + n.toString(16)).toLowerCase();
                else
                    return ("0x" + ("000" + n.toString(16)).slice(-4)).toLowerCase();
            }
            Thumb.tohex = tohex;
            function expect(disasm) {
                var exp = [];
                var asm = disasm.replace(/^([0-9a-fA-F]{4})\s/gm, function (w, n) {
                    exp.push(parseInt(n, 16));
                    return "";
                });
                var b = new Binary();
                b.throwOnError = true;
                b.disablePeepHole = true;
                b.emit(asm);
                if (b.errors.length > 0) {
                    console.log(b.errors[0].message);
                    TDev.Util.oops("ASMTEST: not expecting errors");
                }
                if (b.buf.length != exp.length)
                    TDev.Util.oops("ASMTEST: wrong buf len");
                for (var i = 0; i < exp.length; ++i) {
                    if (b.buf[i] != exp[i])
                        TDev.Util.oops("ASMTEST: wrong buf content, exp:" + tohex(exp[i]) + ", got: " + tohex(b.buf[i]));
                }
            }
            function test() {
                expectError("lsl r0, r0, #8");
                expectError("push {pc,lr}");
                expectError("push {r17}");
                expectError("mov r0, r1 foo");
                expectError("movs r14, #100");
                expectError("push {r0");
                expectError("push lr,r0}");
                expectError("pop {lr,r0}");
                expectError("b #+11");
                expectError("b #+102400");
                expectError("bne undefined_label");
                expectError(".foobar");
                expect("0200      lsls    r0, r0, #8\n" + "b500      push    {lr}\n" + "2064      movs    r0, #100        ; 0x64\n" + "b401      push    {r0}\n" + "bc08      pop     {r3}\n" + "b501      push    {r0, lr}\n" + "bd20      pop {r5, pc}\n" + "bc01      pop {r0}\n" + "4770      bx      lr\n" + "0000      .balign 4\n" + "e6c0      .word   -72000\n" + "fffe\n");
                expect("4291      cmp     r1, r2\n" + "d100      bne     l6\n" + "e000      b       l8\n" + "1840  l6: adds    r0, r0, r1\n" + "4718  l8: bx      r3\n");
                expect("          @stackmark base\n" + "b403      push    {r0, r1}\n" + "          @stackmark locals\n" + "9801      ldr     r0, [sp, locals@1]\n" + "b401      push    {r0}\n" + "9802      ldr     r0, [sp, locals@1]\n" + "bc01      pop     {r0}\n" + "          @stackempty locals\n" + "9901      ldr     r1, [sp, locals@1]\n" + "9102      str     r1, [sp, base@0]\n" + "          @stackempty locals\n" + "b002      add     sp, #8\n" + "          @stackempty base\n");
                expect("b090      sub sp, #4*16\n" + "b010      add sp, #4*16\n");
                expect("6261      .string \"abc\"\n" + "0063      \n");
                expect("6261      .string \"abcde\"\n" + "6463      \n" + "0065      \n");
                expect("3042      adds r0, 0x42\n" + "1c0d      adds r5, r1, #0\n" + "d100      bne #0\n" + "2800      cmp r0, #0\n" + "6b28      ldr r0, [r5, #48]\n" + "0200      lsls r0, r0, #8\n" + "2063      movs r0, 0x63\n" + "4240      negs r0, r0\n" + "46c0      nop\n" + "b500      push {lr}\n" + "b401      push {r0}\n" + "b402      push {r1}\n" + "b404      push {r2}\n" + "b408      push {r3}\n" + "b520      push {r5, lr}\n" + "bd00      pop {pc}\n" + "bc01      pop {r0}\n" + "bc02      pop {r1}\n" + "bc04      pop {r2}\n" + "bc08      pop {r3}\n" + "bd20      pop {r5, pc}\n" + "9003      str r0, [sp, #4*3]\n");
            }
            Thumb.test = test;
        })(Thumb = AST.Thumb || (AST.Thumb = {}));
    })(AST = TDev.AST || (TDev.AST = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var J = TDev.AST.Json;
    var Embedded;
    (function (Embedded) {
        var H = Embedded.Helpers;
        function parseScript(text) {
            return TDev.AST.loadScriptAsync(function (id) {
                if (id == "")
                    return TDev.Promise.as(text);
                else
                    return TDev.World.getAnyScriptAsync(id);
            }, "").then(function (resp) {
                var s = TDev.Script;
                TDev.Script = null;
                return TDev.Promise.as(s);
            });
        }
        Embedded.parseScript = parseScript;
        function makeOutMbedErrorMsg(json) {
            var errorMsg = "unknown error";
            if (json.mbedresponse) {
                if (json.messages) {
                    var messages = json.messages.filter(function (m) { return m.severity == "error" || m.type == "Error"; });
                    errorMsg = messages.map(function (m) { return m.message + "\n" + m.text; }).join("\n");
                }
                else if (json.mbedresponse.result) {
                    errorMsg = json.mbedresponse.result.exception;
                }
            }
            return errorMsg;
        }
        Embedded.makeOutMbedErrorMsg = makeOutMbedErrorMsg;
        ;
        function compile1(globalNameMap, libs, resolveMap, a) {
            try {
                var libRef = H.mkLibraryRef(a.name);
                var libName = a.isLibrary ? a.name : null;
                var env = H.emptyEnv(globalNameMap, libName);
                Embedded.lift(env, a);
                var e = new Embedded.Emitter(libRef, libs, resolveMap);
                e.visit(env, a);
                return e;
            }
            catch (e) {
                console.error("Compilation error", e);
                throw e;
            }
        }
        function buildResolveMap(libs) {
            var idToAbsoluteName = {};
            libs.map(function (l) {
                idToAbsoluteName[l.id] = l.name;
            });
            return libs.map(function (l) {
                var map = {};
                l.resolveClauses.map(function (r) {
                    map[r.name] = idToAbsoluteName[r.defaultLibId];
                });
                return map;
            });
        }
        var reservedNames = [
            "user_types",
            "globals",
            "create",
            "collection",
            "touch_develop",
            "ref",
            "ds1307",
            "string",
            "action",
            "math",
            "number",
            "boolean",
            "bits",
            "internal_main",
            "Number",
            "Boolean",
            "String",
            "ManagedString",
            "Collection",
            "Collection_of",
            "Ref",
            "TdError",
            "DalAdapter",
            "MicroBitPin",
        ];
        function compile(a) {
            var libraries = a.decls.filter(function (d) { return d.nodeType == "library"; });
            var resolveMap = buildResolveMap(libraries);
            var mainResolveMap = {};
            var textPromises = libraries.map(function (j, i) {
                var pubId = j.libIdentifier;
                return TDev.AST.loadScriptAsync(TDev.World.getAnyScriptAsync, pubId).then(function (resp) {
                    var s = TDev.Script;
                    TDev.Script = resp.prevScript;
                    var jApp = J.dump(s);
                    mainResolveMap[libraries[i].name] = jApp.name;
                    return TDev.Promise.as(jApp);
                });
            });
            textPromises.push(TDev.Promise.as(a));
            return TDev.Promise.join(textPromises).then(function (everything) {
                Object.keys(resolveMap).forEach(function (libName) {
                    var libMap = resolveMap[libName];
                    Object.keys(libMap).forEach(function (x) {
                        libMap[x] = mainResolveMap[libMap[x]];
                    });
                });
                resolveMap.push(mainResolveMap);
                var globalNameMap = {
                    libraries: {},
                    program: null,
                };
                everything.forEach(function (a) {
                    var tdToCpp = {};
                    var cppToTd = {};
                    everything.map(function (a) { return H.mangle(a.name); }).concat(reservedNames).forEach(function (x) { return cppToTd[x] = true; });
                    a.decls.forEach(function (d) {
                        var n = H.freshName(cppToTd, d.name);
                        cppToTd[n] = true;
                        tdToCpp[d.name] = n;
                    });
                    if (a.isLibrary)
                        globalNameMap.libraries[a.name] = tdToCpp;
                    else
                        globalNameMap.program = tdToCpp;
                });
                var compiled = everything.map(function (a, i) { return compile1(globalNameMap, everything, resolveMap[i], a); });
                return TDev.Promise.as(compiled.map(function (x) { return x.prelude; }).concat(["namespace touch_develop {"]).concat(compiled.map(function (x) { return x.tPrototypes; })).concat(compiled.map(function (x) { return x.tCode; })).concat(compiled.map(function (x) { return x.prototypes; })).concat(compiled.map(function (x) { return x.code; })).concat(["}"]).filter(function (x) { return x != ""; }).join("\n") + "\n" + (a.isLibrary ? "\nvoid app_main() {\n" + "  uBit.display.scroll(\"Error: trying to run a library\");\n" + "}\n" : "\nvoid app_main() {\n" + "  touch_develop::main();\n" + "}\n") + "\n\n// vim: sw=2 ts=2");
            });
        }
        Embedded.compile = compile;
    })(Embedded = TDev.Embedded || (TDev.Embedded = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var Hex;
    (function (Hex) {
        var getCacheTableAsync = function () { return TDev.Storage.getTableAsync("ArtCache"); };
        var maxItems = 5;
        function setValueAsync(t, k, v) {
            var st = {};
            st[k] = v;
            return t.setItemsAsync(st);
        }
        function storeHexInfoAsync(sha, entry) {
            var key = "hex-" + sha;
            return getCacheTableAsync().then(function (table) {
                var setPr = setValueAsync(table, key, entry);
                return table.getValueAsync("hex:keys").then(function (currKeys) {
                    if (!currKeys)
                        currKeys = "[]";
                    var lst = JSON.parse(currKeys);
                    lst.push(key);
                    if (lst.length > maxItems) {
                        lst = lst.slice(-maxItems);
                        setPr = setPr.then(function () { return table.getKeysAsync(); }).then(function (keys) {
                            var del = {};
                            keys.forEach(function (k) {
                                if (/^hex-/.test(k) && lst.indexOf(k) == -1) {
                                    TDev.Util.log("delete " + k);
                                    del[k] = null;
                                }
                            });
                            return table.setItemsAsync(del);
                        });
                    }
                    return setPr.then(function () { return setValueAsync(table, "hex:keys", JSON.stringify(lst)); });
                });
            });
        }
        function loadHexInfoAsync(sha) {
            var key = "hex-" + sha;
            return getCacheTableAsync().then(function (table) { return table.getValueAsync(key); });
        }
        var downloadCache = {};
        function downloadHexInfoAsync(extInfo) {
            if (downloadCache.hasOwnProperty(extInfo.sha))
                return downloadCache[extInfo.sha];
            return (downloadCache[extInfo.sha] = downloadHexInfoCoreAsync(extInfo));
        }
        function downloadHexInfoCoreAsync(extInfo) {
            var hexurl = TDev.Cloud.config.primaryCdnUrl + "/compile/" + extInfo.sha;
            return TDev.Util.httpGetTextAsync(hexurl + ".hex").then(function (text) { return text; }, function (e) { return TDev.Cloud.postPrivateApiAsync("compile/extension", { data: extInfo.compileData }).then(function (ret) {
                var r = new TDev.PromiseInv();
                var tryGet = function () { return TDev.Util.httpGetJsonAsync(ret.hex.replace(/\.hex/, ".json")).then(function (json) {
                    if (!json.success)
                        TDev.ModalDialog.showText(JSON.stringify(json, null, 1), TDev.lf("Compilation error"));
                    else
                        r.success(TDev.Util.httpGetTextAsync(hexurl + ".hex"));
                }, function (e) { return TDev.Util.setTimeout(1000, tryGet); }); };
                tryGet();
                return r;
            }); }).then(function (text) { return TDev.Util.httpGetJsonAsync(hexurl + "-metainfo.json").then(function (meta) {
                meta.hex = text.split(/\r?\n/);
                return meta;
            }); });
        }
        function getHexInfoAsync(extInfo) {
            if (!extInfo.sha)
                return TDev.Promise.as(null);
            if (TDev.AST.Bytecode.isSetupFor(extInfo))
                return TDev.Promise.as(null);
            if (TDev.Cloud.config.microbitGitTag == "local") {
                if (extInfo.hasExtension)
                    throw new Error("?microbit=local not allowed when compiling with extensions");
                if (!TDev.bytecodeInfo)
                    throw new Error("?microbit=local requires bytecode.js file");
                return TDev.Promise.as(TDev.bytecodeInfo);
            }
            TDev.Util.log("get hex info: " + extInfo.sha);
            return loadHexInfoAsync(extInfo.sha).then(function (res) {
                if (res) {
                    TDev.Util.log("get from world: " + res.length);
                    var meta = JSON.parse(res);
                    meta.hex = decompressHex(meta.hex);
                    return TDev.Promise.as(meta);
                }
                else {
                    if (TDev.Cloud.isOffline())
                        return TDev.Promise.as(null);
                    return downloadHexInfoAsync(extInfo).then(function (meta) {
                        var origHex = meta.hex;
                        meta.hex = compressHex(meta.hex);
                        var store = JSON.stringify(meta);
                        meta.hex = origHex;
                        return storeHexInfoAsync(extInfo.sha, store).then(function () { return meta; });
                    });
                }
            });
        }
        function preCacheEmptyExtensionAsync(fromEditor) {
            if (fromEditor === void 0) { fromEditor = false; }
            if (!TDev.Cloud.isRestricted())
                return TDev.Promise.as();
            var extInfo = TDev.AST.Bytecode.getExtensionInfo(null);
            if (extInfo.errors)
                throw new Error(extInfo.errors);
            return getHexInfoAsync(extInfo).then(function (meta) {
                if (meta && fromEditor)
                    TDev.AST.Bytecode.setupFor(extInfo, meta);
            });
        }
        Hex.preCacheEmptyExtensionAsync = preCacheEmptyExtensionAsync;
        function cliCompileAsync(app, scriptId) {
            if (scriptId === void 0) { scriptId = ""; }
            var guid = app.localGuid;
            var extInfo = TDev.AST.Bytecode.getExtensionInfo(app);
            if (extInfo.errors)
                throw new Error(extInfo.errors);
            var hd = {
                meta: {
                    name: app.getName(),
                    comment: app.getDescription(),
                },
                status: scriptId ? "published" : "unpublished",
                scriptId: scriptId,
            };
            return TDev.Promise.join([getHexInfoAsync(extInfo), compressSourceAsync(app.serialize(), hd)]).then(function (r) {
                TDev.AST.Bytecode.setupFor(extInfo, r[0]);
                var c = new TDev.AST.Bytecode.Compiler(app);
                c.run();
                var res = c.serialize(false, r[1][0], r[1][1]);
                if (!res.data)
                    throw new Error("no hex data");
                return res;
            });
        }
        Hex.cliCompileAsync = cliCompileAsync;
        function compressSourceAsync(text, hd) {
            var meta = JSON.stringify(TDev.World.stripHeaderForSave(hd));
            var lzma = window.LZMA;
            if (!lzma)
                return TDev.Promise.as([meta, TDev.Util.stringToUint8Array(TDev.Util.toUTF8(text))]);
            var newMeta = {
                compression: "LZMA",
                headerSize: meta.length,
                textSize: text.length,
                name: hd.name,
            };
            return TDev.lzmaCompressAsync(meta + text).then(function (cbuf) { return [JSON.stringify(newMeta), cbuf]; });
        }
        var firstTime = true;
        function compile(app, compilationStartTime, saveStateAsync, showSource, source, onCompiled) {
            var times = "";
            var startTime = TDev.Util.now();
            times += TDev.Util.fmt("; type check before compile {0}ms\n", startTime - compilationStartTime);
            var guid = app.localGuid;
            var st = saveStateAsync().then(function () { return TDev.Promise.join([source || TDev.World.getInstalledScriptAsync(guid), TDev.World.getInstalledHeaderAsync(guid)]); }).then(function (r) { return compressSourceAsync(r[0], r[1]); }).then(function (r) {
                var saveDone = TDev.Util.now();
                times += TDev.Util.fmt("; save time {0}ms\n", saveDone - startTime);
                return r;
            });
            var extensionStart = TDev.Util.now();
            var extInfo = TDev.AST.Bytecode.getExtensionInfo(app);
            if (extInfo.errors) {
                TDev.ModalDialog.info(TDev.lf("Errors compiling glue.cpp extensions"), extInfo.errors);
                return;
            }
            getHexInfoAsync(extInfo).done(function (meta) {
                TDev.AST.Bytecode.setupFor(extInfo, meta);
                var realCompileStartTime = TDev.Util.now();
                times += TDev.Util.fmt("; glue.cpp extesion handling {0}ms\n", realCompileStartTime - extensionStart);
                var c = new TDev.AST.Bytecode.Compiler(app);
                try {
                    c.run();
                }
                catch (e) {
                    if (e.bitvmUserError) {
                        TDev.ModalDialog.info(e.message, TDev.lf("If you're using any special library, please contact the author. Otherwise contact BBC micro:bit support."));
                    }
                    else {
                        if (app != TDev.Script)
                            e.bugAttachments = [app.serialize()];
                        TDev.Util.reportError("bitvm compile", e, false);
                        if (TDev.dbg)
                            TDev.ModalDialog.showText(e.stack);
                        else
                            TDev.HTML.showErrorNotification(TDev.lf("Oops, something happened! If this keeps happening, contact BBC micro:bit support."));
                    }
                    return;
                }
                var compileStop = TDev.Util.now();
                times += TDev.Util.fmt("; to assembly {0}ms\n", compileStop - realCompileStartTime);
                st.then(function (r) {
                    var asmStart = TDev.Util.now();
                    var res = c.serialize(!firstTime, r[0], r[1]);
                    times += TDev.Util.fmt("; assemble time {0}ms\n", TDev.Util.now() - asmStart);
                    if (showSource)
                        TDev.ModalDialog.showText(times + res.csource);
                    if (!res.sourceSaved) {
                        TDev.HTML.showWarningNotification("program compiled, but without the source; to save for later use the 'save' button");
                    }
                    firstTime = false;
                    if (res.data) {
                        var fn = TDev.Util.toFileName("microbit-" + app.getName(), 'script') + ".hex";
                        TDev.HTML.browserDownloadText(res.data, fn, res.contentType);
                        if (onCompiled)
                            onCompiled(fn, "data:" + res.contentType + ";base64," + TDev.Util.base64EncodeBytes(TDev.Util.stringToUint8Array(TDev.Util.toUTF8(res.data))));
                    }
                }).done(function () {
                }, function (e) {
                    TDev.Util.reportError("bitvm download", e, false);
                    if (TDev.dbg)
                        TDev.ModalDialog.showText(e.stack);
                    else
                        TDev.HTML.showErrorNotification(TDev.lf("Oops, something happened! If this keeps happening, contact BBC micro:bit support."));
                });
            });
        }
        Hex.compile = compile;
        function decompressHex(hex) {
            var outp = [];
            for (var i = 0; i < hex.length; i++) {
                var m = /^([@!])(....)$/.exec(hex[i]);
                if (!m) {
                    outp.push(hex[i]);
                    continue;
                }
                var addr = parseInt(m[2], 16);
                var nxt = hex[++i];
                var buf = "";
                if (m[1] == "@") {
                    buf = "";
                    var cnt = parseInt(nxt, 16);
                    while (cnt-- > 0) {
                        buf += "\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0";
                    }
                }
                else {
                    buf = atob(nxt);
                }
                TDev.Util.assert(buf.length > 0);
                TDev.Util.assert(buf.length % 16 == 0);
                for (var j = 0; j < buf.length;) {
                    var bytes = [0x10, (addr >> 8) & 0xff, addr & 0xff, 0];
                    addr += 16;
                    for (var k = 0; k < 16; ++k) {
                        bytes.push(buf.charCodeAt(j++));
                    }
                    var chk = 0;
                    for (var k = 0; k < bytes.length; ++k)
                        chk += bytes[k];
                    bytes.push((-chk) & 0xff);
                    var r = ":";
                    for (var k = 0; k < bytes.length; ++k) {
                        var b = bytes[k] & 0xff;
                        if (b <= 0xf)
                            r += "0";
                        r += b.toString(16);
                    }
                    outp.push(r.toUpperCase());
                }
            }
            return outp;
        }
        function compressHex(hex) {
            var outp = [];
            for (var i = 0; i < hex.length; i += j) {
                var addr = -1;
                var outln = "";
                var j = 0;
                var zeroMode = false;
                while (j < 500) {
                    var m = /^:10(....)00(.{32})(..)$/.exec(hex[i + j]);
                    if (!m)
                        break;
                    var h = m[2];
                    var isZero = /^0+$/.test(h);
                    var newaddr = parseInt(m[1], 16);
                    if (addr == -1) {
                        zeroMode = isZero;
                        outp.push((zeroMode ? "@" : "!") + m[1]);
                        addr = newaddr - 16;
                    }
                    else {
                        if (isZero != zeroMode)
                            break;
                        if (addr + 16 != newaddr)
                            break;
                    }
                    if (!zeroMode)
                        outln += h;
                    addr = newaddr;
                    j++;
                }
                if (j == 0) {
                    outp.push(hex[i]);
                    j = 1;
                }
                else {
                    if (zeroMode) {
                        outp.push(j.toString(16));
                    }
                    else {
                        var bin = "";
                        for (var k = 0; k < outln.length; k += 2)
                            bin += String.fromCharCode(parseInt(outln.slice(k, k + 2), 16));
                        outp.push(btoa(bin));
                    }
                }
            }
            return outp;
        }
    })(Hex = TDev.Hex || (TDev.Hex = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var Embedded;
    (function (Embedded) {
        function packageApp(name, sources) {
            if (typeof (JSZip) === 'undefined')
                return undefined;
            var zip = new JSZip();
            var vscode = zip.folder(".vscode");
            vscode.file("tasks.json", JSON.stringify({
                "version": "0.1.0",
                "command": "yotta",
                "isShellCommand": true,
                "args": ["--target", "bbc-microbit-classic-gcc"],
                "tasks": [
                    {
                        "taskName": "build",
                        "args": [],
                        "isBuildCommand": true,
                        "problemMatcher": "$msCompile"
                    }
                ]
            }, null, "4"));
            zip.file("module.json", JSON.stringify({
                "name": TDev.Util.toFileName(name, "microbit-script"),
                "version": "0.0.0",
                "keywords": ["microbit"],
                "dependencies": {
                    "microbit-touchdevelop": "microsoft/microbit-touchdevelop#" + TDev.Cloud.config.microbitGitTag
                },
                "bin": "./source",
            }, null, 4));
            var source = zip.folder("source");
            Object.keys(sources).forEach(function (fn) { return source.file(fn, sources[fn]); });
            return "data:application/zip;base64," + zip.generate({ type: "base64" });
        }
        Embedded.packageApp = packageApp;
    })(Embedded = TDev.Embedded || (TDev.Embedded = {}));
})(TDev || (TDev = {}));

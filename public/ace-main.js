var TDev;
(function (TDev) {
    var External;
    (function (External) {
        (function (MessageType) {
            MessageType[MessageType["Init"] = 0] = "Init";
            MessageType[MessageType["Metadata"] = 1] = "Metadata";
            MessageType[MessageType["MetadataAck"] = 2] = "MetadataAck";
            MessageType[MessageType["Save"] = 3] = "Save";
            MessageType[MessageType["SaveAck"] = 4] = "SaveAck";
            MessageType[MessageType["Compile"] = 5] = "Compile";
            MessageType[MessageType["CompileAck"] = 6] = "CompileAck";
            MessageType[MessageType["Merge"] = 7] = "Merge";
            MessageType[MessageType["Quit"] = 8] = "Quit";
            MessageType[MessageType["Upgrade"] = 9] = "Upgrade";
            MessageType[MessageType["Run"] = 10] = "Run";
            MessageType[MessageType["Resized"] = 11] = "Resized";
            MessageType[MessageType["NewBaseVersion"] = 12] = "NewBaseVersion";
            MessageType[MessageType["Load"] = 13] = "Load";
            MessageType[MessageType["TypeCheck"] = 14] = "TypeCheck";
            MessageType[MessageType["Help"] = 15] = "Help";
        })(External.MessageType || (External.MessageType = {}));
        var MessageType = External.MessageType;
        ;
        (function (Status) {
            Status[Status["Ok"] = 0] = "Ok";
            Status[Status["Error"] = 1] = "Error";
        })(External.Status || (External.Status = {}));
        var Status = External.Status;
        ;
        (function (SaveLocation) {
            SaveLocation[SaveLocation["Local"] = 0] = "Local";
            SaveLocation[SaveLocation["Cloud"] = 1] = "Cloud";
        })(External.SaveLocation || (External.SaveLocation = {}));
        var SaveLocation = External.SaveLocation;
        ;
        (function (Language) {
            Language[Language["TouchDevelop"] = 0] = "TouchDevelop";
            Language[Language["CPlusPlus"] = 1] = "CPlusPlus";
        })(External.Language || (External.Language = {}));
        var Language = External.Language;
    })(External = TDev.External || (TDev.External = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    function log(message) {
        document.getElementById("log").textContent += message + "\n";
    }
    function hashCode(s) {
        var hash = 0;
        var len = s.length;
        if (len == 0)
            return hash;
        var chr = 0;
        for (var i = 0, len = s.length; i < len; i++) {
            chr = s.charCodeAt(i);
            hash = ((hash << 5) - hash) + chr;
            hash |= 0;
        }
        return hash;
    }
    function isAllowedOrigin(origin) {
        return origin.indexOf(document.location.origin) == 0 || hashCode(origin) == -1042622320;
    }
    var outer = null;
    var origin = null;
    var editor = null;
    var scriptName = null;
    var currentVersion;
    window.addEventListener("message", function (event) {
        if (!isAllowedOrigin(event.origin))
            return;
        if (!outer || !origin) {
            outer = event.source;
            origin = event.origin;
        }
        receive(event.data);
    });
    function receive(message) {
        console.log("[inner message]", message);
        switch (message.type) {
            case 0 /* Init */:
                setupEditor(message);
                setupButtons();
                mergeIfNeeded(message);
                break;
        }
    }
    function post(message) {
        if (!outer)
            console.error("Invalid state");
        outer.postMessage(message, origin);
    }
    function mergeIfNeeded(message) {
        if (message.merge) {
            log("[merge] merge request, base = " + message.merge.base.baseSnapshot + ", theirs = " + message.merge.theirs.baseSnapshot + ", mine = " + message.script.baseSnapshot);
        }
        currentVersion = message.script.baseSnapshot;
        log("[revisions] current version is " + currentVersion);
    }
    function setupEditor(message) {
        var state = message.script.editorState;
        editor = ace.edit("editor");
        editor.setTheme("ace/theme/twilight");
        editor.getSession().setMode("ace/mode/c_cpp");
        editor.setValue(message.script.scriptText);
        editor.clearSelection();
        scriptName = message.script.metadata.name;
        log("[loaded] version from " + state.lastSave);
    }
    function setupButtons() {
        document.querySelector("#command-save").addEventListener("click", function () {
            var message = {
                type: 3 /* Save */,
                script: {
                    scriptText: editor.getValue(),
                    editorState: {
                        lastSave: new Date()
                    },
                    baseSnapshot: currentVersion,
                    metadata: {
                        name: scriptName,
                        comment: ""
                    }
                },
            };
            post(message);
        });
        document.querySelector("#command-compile").addEventListener("click", function () {
            post({ type: 5 /* Compile */ });
        });
        document.querySelector("#command-quit").addEventListener("click", function () {
            post({ type: 8 /* Quit */ });
        });
    }
})(TDev || (TDev = {}));

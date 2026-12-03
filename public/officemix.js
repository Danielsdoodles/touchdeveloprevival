var TDev;
(function (TDev) {
    var _origin = 'https://www.touchdevelop.com';
    TDev._storeUrl = 'https://www.touchdevelop.com/users/TouchDevelopSamples/touchdevelopedu/';
    var _webAppRootUrl = 'https://www.touchdevelop.com/';
    TDev._dbg = false;
    TDev._standAloneApp = false;
    var _editor;
    var _lab;
    var _currentApp;
    var _isPreviewMode = false;
    var _leaderboardIndex = 1;
    var _tutorialIndex = 2;
    var _indexMap = [{ value: 0, mapped: 0 }];
    var _isStore = false;
    var _onDeactivate = 0;
    function handleError(err) {
        log('error: ' + err);
        return err;
    }
    TDev.handleError = handleError;
    function getAppUrl(data) {
        var url = _webAppRootUrl + "users/@" + data.data.userid + "-/@" + data.data.id + "-";
        if (data.releaseid)
            url += "?releaseid=" + data.releaseid;
        log("td: AppUrl - " + url);
        return url;
    }
    function getTutorialUrl(data) {
        var url = _webAppRootUrl + "app/beta?temporaryStorage=1#hub:follow:" + data.data.id + ":officemix";
        log("td: TutUrl - " + url);
        return url;
    }
    function setUrl(url) {
        if (url == TDev._storeUrl)
            _isStore = true;
        else
            _isStore = false;
        var frame = document.getElementById("tdFrame");
        frame.src = url;
        log(" td: new src= " + frame.src);
    }
    TDev.setUrl = setUrl;
    function loadApp(data, mode) {
        log("td: data recieved in load app = " + JSON.stringify(data));
        if (!TDev._standAloneApp)
            show("another");
        _currentApp = data;
        if ((!data.data.userid) || data.data.userid == "")
            setUrl(getTutorialUrl(data));
        else
            setUrl(getAppUrl(data));
        document.getElementById("AppStatus").innerText = data.data.name;
        updateChrome();
    }
    function loadTutorial(data, mode) {
        log("td: setting up tutorial metadata");
        if (!TDev._standAloneApp)
            show("another");
        _currentApp = data;
        document.getElementById("AppStatus").innerText = "Selected " + data.data.name;
        updateChrome();
    }
    function loadStore() {
        _currentApp = undefined;
        setUrl(TDev._storeUrl);
        elt("AppStatus").innerText = "Select an App";
        updateChrome();
    }
    function setHeight(id, htPercent, htPixel) {
        elt(id).style.height = "calc(" + htPercent + "% - " + htPixel + "px)";
        elt(id).style.height = "-moz-calc(" + htPercent + "% - " + htPixel + "px)";
        elt(id).style.height = "-webkit-calc(" + htPercent + "% - " + htPixel + "px)";
    }
    function updateChrome() {
        log("td: updating chrome");
        if (_editor) {
            show("preview");
            hide("edit");
            show("chrome");
            setHeight("mainContent", 100, 50);
        }
        else {
            hide("preview");
            show("edit");
            if (_isPreviewMode) {
                show("chrome");
                setHeight("mainContent", 100, 50);
            }
            else {
                hide("chrome");
                setHeight("mainContent", 100, 10);
            }
        }
        log("td: disablling preview mode");
        _isPreviewMode = false;
    }
    TDev.updateChrome = updateChrome;
    function currentMode() {
        if (_editor) {
            return Labs.Core.LabMode.Edit;
        }
        return Labs.Core.LabMode.View;
    }
    function createHints(values) {
        return {
            hints: values.map(function (v) { return {
                isHint: true,
                value: v
            }; })
        };
    }
    function addHints(index, hints) {
        _editor.getConfiguration(function (err, config) {
            if (err)
                return postError("addHints", err);
            if (config.components[index]) {
                config.components[index].values = createHints(hints);
                _editor.setConfiguration(config, function (err, unused) {
                    if (err)
                        postError("addHints", err);
                    else
                        postSuccess("addHints");
                });
            }
            else
                postError("addHints", "invalid config index");
        });
    }
    function createActivityComponent(data) {
        var comp = {
            name: data.name,
            type: Labs.Components.ActivityComponentType,
            secure: false,
            values: data.values,
            data: data.data
        };
        return comp;
    }
    function createChoiceComponent(data) {
        var comp = {
            name: data.name,
            type: Labs.Components.ChoiceComponentType,
            secure: false,
            choices: data.choices,
            maxAttempts: 0,
            values: data.values,
            maxScore: data.maxScore,
            hasAnswer: data.hasAnswer,
            answer: data.answer,
            timeLimit: 0,
            data: data.data
        };
        return comp;
    }
    function createInputComponent(data) {
        var comp = {
            name: data.name,
            type: Labs.Components.InputComponentType,
            secure: false,
            values: data.values,
            maxScore: data.maxScore,
            hasAnswer: data.hasAnswer,
            answer: data.answer,
            timeLimit: 0,
            data: data.data
        };
        return comp;
    }
    function getAppComponentData(componentNumber) {
        var comp = _lab.components[componentNumber];
        if (comp && comp.component && comp.component.data) {
            var cdata = comp.component.data;
            if (cdata.userData)
                return postData('labGetComponentConfig', cdata.userData);
        }
        postError("labGetComponentConfig", "invalid component number");
    }
    function completeGetAppConfigurationAsync(comp) {
        if (!comp)
            return postError("editorGetConfig", "invalid component");
        log("td: sending config: ");
        postData('editorGetConfig', comp.data.userData);
    }
    function getAppConfigurationAsync(configNumber) {
        var cn = configNumber;
        log('td: get config ' + configNumber);
        _editor.getConfiguration(function (err, config) {
            if (err)
                return postError("editorGetConfig", err);
            log("td: component size: " + config.components.length);
            if (config.components[cn]) {
                log("td: " + JSON.stringify(config.components[cn]));
                completeGetAppConfigurationAsync(config.components[cn]);
                return;
            }
            postError("editorGetConfig", "invalid config number");
        });
    }
    function saveAppConfiguration(data, type) {
        if (!_editor)
            return postError("editorSetConfig", "while trying to save configuration, editor not opened");
        log("td: saving app config: " + JSON.stringify(data));
        var newComp = undefined;
        var configNumber = data.index;
        switch (type) {
            case "activity":
                newComp = createActivityComponent(data);
                break;
            case "input":
                newComp = createInputComponent(data);
                break;
            case "choice":
                newComp = createChoiceComponent(data);
                break;
            default:
                return postError("editorSetConfig", "invalid component type");
        }
        _editor.getConfiguration(function (err, config) {
            if (err)
                return postError("editorSetConfig", err);
            log("td: component size: " + config.components.length);
            config.components[configNumber] = newComp;
            config.components[0].data.indexMap = _indexMap;
            _editor.setConfiguration(config, function (err, unused) {
                if (err)
                    return postError("editorSetConfig", err);
                log("td: configuration modified at level " + configNumber);
                postSuccess("editorSetConfig");
            });
        });
    }
    function saveEditorConfiguration(data, leaderboard, tutorial) {
        if (!_editor) {
            log("td: error while trying to save configuration, editor not opened");
            return;
        }
        if (!data) {
            log("td: clearing config");
            var comp = createActivityComponent({ name: undefined, data: undefined });
            _editor.setConfiguration({
                appVersion: { major: 1, minor: 0 },
                components: [comp],
                analytics: undefined,
                timeline: undefined,
                name: undefined
            }, function (err, unused) {
                if (err)
                    return handleError(err);
                log("td: configuration cleared");
            });
            return;
        }
        log("td: saving configuration");
        log("td: datakind " + data.kind + "  id:" + data.data.id + "  name:" + data.data.name + "   userid:" + data.data.userid);
        var name = undefined;
        if (data.data.name)
            name = data.data.name;
        var editComp = createActivityComponent({
            name: name,
            data: { auto: false, userData: data, indexMap: _indexMap }
        });
        var leadComp = createInputComponent(leaderboard);
        var components = [editComp, leadComp];
        if (tutorial) {
            var tutComp = createActivityComponent(tutorial);
            components.push(tutComp);
        }
        _editor.setConfiguration({
            appVersion: { major: 1, minor: 0 },
            components: components,
            analytics: undefined,
            timeline: undefined,
            name: name
        }, function (err, unused) {
            if (err)
                return handleError(err);
            log("td: configuration saved");
        });
    }
    function queryUrl(param) {
        var params = window.location.search.substring(1).split("&");
        while (Array.isArray(params) && params.length) {
            var pairs = params.shift().split("=");
            if (pairs[0] === param)
                return pairs[1];
        }
        return undefined;
    }
    function loadStandAloneAppConfig() {
        var data = {
            kind: "scriptSelected",
            data: {
                id: queryUrl("id"),
                name: queryUrl("name"),
                userid: queryUrl("userid")
            },
            releaseid: queryUrl("releaseid")
        };
        log("td: data: " + JSON.stringify(data));
        if (/isTutorial/.test(window.location.href))
            receiveTutorialSelected(data);
        else
            receiveScriptSelected(data);
    }
    function loadStoreOrApp() {
        if (_editor) {
            log("td: found editor");
            _editor.getConfiguration(function (err, config) {
                log("td: erditor config found");
                if (err)
                    return handleError(err);
                if (config && config.components[0] && config.components[0].data) {
                    log("td: lab-data found!");
                    _indexMap = (config.components[0].data.indexMap);
                    loadApp(config.components[0].data.userData, currentMode());
                    return;
                }
                else {
                    if (TDev._standAloneApp) {
                        log("td: Stand Alone app detected.");
                        loadStandAloneAppConfig();
                    }
                    else {
                        log("td: no lab data found. Restoring the store.");
                        loadStore();
                    }
                }
            });
        }
        else if (_lab) {
            log("td: lab found");
            var comp = _lab.components[0];
            if (comp && comp.component && comp.component.data && comp.component.data.userData) {
                var appConfig = (comp.component.data.userData);
                log("td: app-config: " + JSON.stringify(appConfig));
                _indexMap = (comp.component.data.indexMap);
                loadApp(appConfig, currentMode());
                return;
            }
            else {
                if (TDev._standAloneApp) {
                    log("td: Stand Alone app detected.");
                    loadStandAloneAppConfig();
                }
                else {
                    log("td: Select app to load from the store before starting lab. Restoring the store");
                    loadStore();
                    return;
                }
            }
        }
        else {
            log("td: no lab/editor found.");
        }
    }
    function saveState(state, callback) {
        if (!_lab) {
            log("td: error while trying to save state, lab not opened");
            return;
        }
        _lab.setState(state, function (err, unused) {
            log("td: state saved");
            callback(err, unused);
        });
    }
    function createAttempt(index) {
        var compA = _lab.components[index];
        if (!compA)
            return postError("attemptComplete", "invalid component index");
        compA.createAttempt(function (err, attempt) {
            if (err)
                return postError("attemptComplete", err);
            else
                postSuccess("attemptComplete");
        });
    }
    function completeActivityAttempt(attempt) {
        attempt.complete(function (err, dummy) {
            if (err)
                return postError("attemptComplete", err);
            else
                postSuccess("attemptComplete");
        });
    }
    function handleActivityAttempt(data, callback) {
        var compA = _lab.components[data.index];
        if (!compA)
            return postError("attemptComplete", "invalid component index " + data.index);
        compA.getAttempts(function (attempts) {
            if (attempts && attempts.length) {
                attempts[attempts.length - 1].resume(function () {
                    callback(attempts[attempts.length - 1], data);
                });
            }
            else {
                compA.createAttempt(function (err, attempt) {
                    if (err)
                        return postError("attemptComplete", err);
                    attempt.resume(function () {
                        callback(attempt, data);
                    });
                });
            }
        });
    }
    function completeInputAttempt(attempt, data) {
        log("td: complete input attempt");
        attempt.submit(new Labs.Components.InputComponentAnswer(data.answer), new Labs.Components.InputComponentResult(data.score, data.isComplete), function (err, submission) {
            if (err)
                return postError("attemptComplete", err);
            postSuccess("attemptComplete");
        });
    }
    function handleInputAttempt(data, callback) {
        var compI = _lab.components[data.index];
        if (!compI)
            return postError("attemptComplete", "invalid component index");
        if (compI.component.type != Labs.Components.InputComponentInstanceType)
            return postError("attemptComplete", "component type mismatch");
        compI.getAttempts(function (attempts) {
            log("td: checking for incomplete attempts");
            if (attempts && attempts.length) {
                attempts[attempts.length - 1].resume(function (err) {
                    if (err)
                        return postError("attemptComplete", err);
                    callback(attempts[attempts.length - 1], data);
                });
            }
            else {
                compI.createAttempt(function (err, attempt) {
                    if (err)
                        return postError("attemptComplete", err);
                    attempt.resume(function () {
                        callback(attempt, data);
                    });
                });
            }
        });
    }
    function completeChoiceAttempt(attempt, data) {
        log("td: complete input attempt");
        attempt.submit(new Labs.Components.InputComponentAnswer(data.answer), new Labs.Components.InputComponentResult(data.score, data.isComplete), function (err, submission) {
            if (err)
                return handleError(err);
            postSuccess("attemptComplete");
        });
    }
    function handleChoiceAttempt(data, callback) {
        var answer = data.answer;
        var answerID = [];
        var compC = _lab.components[data.index];
        if (!compC)
            return postError("attemptComplete", "invalid component index");
        if (compC.component.type != Labs.Components.ChoiceComponentInstanceType)
            return postError("attemptComplete", "component type mismatch");
        if (compC && compC.component && compC.component.choices && answer.length) {
            for (var it in answer) {
                var choices = compC.component.choices;
                for (var it2 in choices) {
                    if (answer[it] == choices[it2].name) {
                        answerID.push(parseInt(choices[it2].id));
                        break;
                    }
                }
            }
            var dataNumAns = { index: data.index, score: data.score, answer: answerID, isComplete: data.isComplete };
            if (data.hintIndex)
                dataNumAns.hintIndex = data.hintIndex;
            if (answer.length == answerID.length) {
                compC.getAttempts(function (attempts) {
                    log("td: checking for incomplete attempts");
                    if (attempts && attempts.length) {
                        attempts[attempts.length - 1].resume(function (err) {
                            if (err)
                                return postError("attemptComplete", err);
                            callback(attempts[attempts.length - 1], dataNumAns);
                        });
                    }
                    else {
                        compC.createAttempt(function (err, attempt) {
                            if (err)
                                postError("attemptComplete", err);
                            attempt.resume(function () {
                                callback(attempt, dataNumAns);
                            });
                        });
                    }
                });
            }
        }
        return handleError("invalid component");
    }
    function handleTutorialComplete() {
        var comp = _lab.components[1];
        if (comp.component && comp.component.data && comp.component.data.auto) {
            var data = { index: _tutorialIndex };
            handleActivityAttempt(data, completeActivityAttempt);
        }
        else {
            log("td: User config already set. Ignoring leaderboard message");
        }
    }
    function handleLeaderboardComplete(score) {
        var comp = _lab.components[1];
        if (comp.component && comp.component.data && comp.component.data.auto) {
            var leaderboardAttemptData = {
                index: _leaderboardIndex,
                score: score,
                answer: score.toString(),
                isComplete: true
            };
            handleInputAttempt(leaderboardAttemptData, completeInputAttempt);
        }
        else {
            log("td: User config already set. Ignoring leaderboard message");
        }
    }
    function postError(kind, err) {
        handleError(err);
        postMessageToApp({ kind: kind, code: "failed" });
    }
    function postSuccess(kind) {
        postMessageToApp({ kind: kind, code: "success" });
    }
    function postData(kind, data) {
        postMessageToApp({ kind: kind, code: "success", data: data });
    }
    function postMessageToApp(msg) {
        log('td: post message to app: ' + JSON.stringify(msg));
        var frame = document.getElementById("tdFrame");
        frame.contentWindow.postMessage(msg, _origin);
        log("posted to app");
    }
    function setDefaultConfigs(data, isTutortial) {
        log("td: setting default configs");
        _indexMap = [{ value: 0, mapped: 0 }];
        if (currentMode() == Labs.Core.LabMode.Edit) {
            var leaderboardData = {
                name: "Leaderboard",
                data: {
                    auto: true,
                    userData: ""
                },
                hasAnswer: false,
                answer: "",
                maxScore: 1,
                index: _leaderboardIndex
            };
            _indexMap.push({ value: _leaderboardIndex, mapped: _leaderboardIndex });
            var tutorialData = {
                name: "Tutorial",
                data: {
                    auto: true,
                    userData: ""
                },
                index: _tutorialIndex
            };
            if (isTutortial)
                _indexMap.push({ value: _tutorialIndex, mapped: _tutorialIndex });
            else
                tutorialData = undefined;
            saveEditorConfiguration(data, leaderboardData, tutorialData);
        }
    }
    function receiveScriptSelected(data) {
        log("selected app " + data.data.name);
        setDefaultConfigs(data, false);
        loadApp(data, currentMode());
    }
    function receiveTutorialSelected(data) {
        log("selected tut " + data.data.name);
        setDefaultConfigs(data, true);
        loadTutorial(data, currentMode());
    }
    function serializeData(data, type) {
        var hints = {};
        if (data.values) {
            hints = createHints(data.values);
        }
        var config = {
            name: data.name,
            index: data.index,
            data: {
                auto: false,
                userData: data.data
            },
            values: hints
        };
        switch (type) {
            case "activity":
                break;
            case "input":
                config.maxScore = data.maxScore;
                config.hasAnswer = data.hasAnswer;
                config.answer = data.answer;
                break;
            case "choice":
                config.maxScore = data.maxScore;
                config.hasAnswer = data.hasAnswer;
                config.answer = data.answer;
                config.choices = [];
                for (var it in data.choices) {
                    var choice = { id: data.choices[it].id, name: data.choices[it].name, value: data.choices[it].value };
                    config.choices.push(choice);
                }
                break;
            default:
                log("td: invalid config type");
                break;
        }
        log("td returning " + JSON.stringify(config));
        return config;
    }
    function fillEmptyIndices(index, toInsert) {
        if (index == 0 || index == 1 || index == 2)
            return 0;
        var ret = _indexMap.filter(function (v) {
            if (v.value == index)
                return true;
            return false;
        });
        if (ret.length > 0) {
            return ret[0].mapped;
        }
        if (!toInsert)
            return 0;
        var maxElem = Math.max.apply(null, _indexMap.map(function (v) {
            return v.mapped;
        }));
        _indexMap.push({ value: index, mapped: maxElem + 1 });
        return maxElem + 1;
    }
    function normalizeIndex(index, toInsert) {
        if (index == undefined || isNaN(Math.floor(index)))
            return 0;
        index = Math.floor(index);
        var newin = fillEmptyIndices(index + 3, toInsert);
        log("td new index: " + newin);
        return newin;
    }
    function receiveEditorMessage(event) {
        log("td: recieving edit message");
        if (event.origin !== _origin)
            return;
        var data = event.data;
        data.kind = data.kind.split("__")[0];
        switch (data.kind) {
            case "scriptSelected":
                receiveScriptSelected(data);
                break;
            case "tutorialSelected":
                receiveTutorialSelected(data);
                break;
            case "connect":
                log("td: sending connection accept message. to edit mode");
                postData('connect', { mode: 'edit' });
                break;
            case "editorSetConfig":
                log("td: recieved: " + JSON.stringify(data));
                data.data.index = normalizeIndex(data.data.index, true);
                if (data.data.index == 0)
                    postError("editorSetConfig", "config number starts from 0");
                else {
                    var appConfig = undefined;
                    switch (data.data.type) {
                        case "activity":
                            appConfig = serializeData(data.data, "activity");
                            break;
                        case "input":
                            appConfig = serializeData((data.data), "input");
                        case "choice":
                            appConfig = serializeData((data.data), "choice");
                            break;
                        default:
                            postError("editorSetConfig", "invalid component type");
                            break;
                    }
                    if (appConfig) {
                        log("td: serialized app config: " + JSON.stringify(appConfig));
                        saveAppConfiguration(appConfig, data.data.type);
                    }
                }
                break;
            case "editorGetConfig":
                log("td: recieved get config: " + JSON.stringify(data));
                data.data.index = normalizeIndex(data.data.index, false);
                if (data.data.index == 0)
                    postError("editorGetConfig", "config number starts from 0");
                else {
                    _editor.getConfiguration(function (err, config) {
                        if (err)
                            postError("editorGetConfig", err);
                        else
                            getAppConfigurationAsync(data.data.index);
                    });
                }
                break;
            case "addHints":
                log("td: recieved addHint: " + JSON.stringify(data));
                data.data.index = normalizeIndex(data.data.index, false);
                if (data.data.index == 0)
                    postError("addHints", "config number starts from 0");
                else {
                    addHints(data.data.index, data.data.hints);
                }
                break;
            default:
                postError(data.kind, "unknown message type");
                break;
        }
    }
    function receiveViewMessage(event) {
        if (event.origin !== _origin)
            return;
        var data = event.data;
        data.kind = data.kind.split("__")[0];
        log("td: receiving view message - " + data.kind);
        switch (data.kind) {
            case "connect":
                log("td: sending connection accept message. to view mode");
                postData("connect", { mode: 'view' });
                break;
            case "labGetState":
                _lab.getState(function (err, state) {
                    if (err)
                        postError("labGetState", err);
                    else {
                        log("td: sending state: " + JSON.stringify(state));
                        postData("labGetState", state);
                    }
                });
                break;
            case "labSetState":
                var state = data.data;
                saveState(state, function (err, unused) {
                    if (err)
                        postError("labSetState", err);
                    else
                        postSuccess("labSetState");
                });
                break;
            case "tutorialComplete":
                log("td: recieved tutorial complete");
                handleTutorialComplete();
                break;
            case "leaderboardScore":
                log("td: recieved leadervoard complete");
                handleLeaderboardComplete(data.data.score);
                break;
            case "attemptStart":
                log("td attempt starting - data recieved : " + JSON.stringify(data.data));
                data.data.index = normalizeIndex(data.data.index, false);
                if (data.data.index == 0)
                    postError("attemptStart", "index starts from 0");
                else
                    createAttempt(data.data.index);
                break;
            case "attemptComplete":
                log("td attempt complete - data recieved : " + JSON.stringify(data.data));
                data.data.index = normalizeIndex(data.data.index, false);
                if (data.data.index == 0)
                    postError("attemptComplete", "index starts from 0");
                else {
                    switch (data.data.type) {
                        case "activity":
                            handleActivityAttempt(data.data, completeActivityAttempt);
                            break;
                        case "input":
                            handleInputAttempt(data.data, completeInputAttempt);
                            break;
                        case "choice":
                            handleChoiceAttempt(data.data, completeChoiceAttempt);
                            break;
                        default:
                            postError("attemptComplete", "invalid activity type");
                    }
                }
                break;
            case "timelineNext":
                Labs.getTimeline().next({}, function (err, unused) {
                    postSuccess("timelineNext");
                });
                break;
            case "getHint":
                log("td: sending hint for: " + JSON.stringify(data.data));
                data.data.index = normalizeIndex(data.data.index, false);
                if (data.data.index == 0)
                    postError("getHint", "index starts from 0");
                else {
                    handleActivityAttempt(data.data, function (attempt, data) {
                        var hints = attempt.getValues("hints");
                        hints[data.hintIndex].getValue(function (err, hint) {
                            if (err)
                                postError("getHint", err);
                            else
                                postData("getHint", { hint: hint });
                        });
                    });
                }
                break;
            case "labGetComponentConfig":
                data.data.index = normalizeIndex(data.data.index, false);
                if (data.data.index == 0)
                    postError("labGetComponentConfig", "index starts from 0");
                else
                    getAppComponentData(data.data.index);
                break;
            case "onDeactivate":
                _onDeactivate = 1;
                postSuccess("onDeactivate");
                break;
            case "deactivateDone":
                _onDeactivate = 0;
                break;
            default:
                postError(data.kind, "unknown message type");
                break;
        }
    }
    function switchMode(mode) {
        log("td: on " + mode);
        window.removeEventListener("message", receiveEditorMessage, false);
        window.removeEventListener("message", receiveViewMessage, false);
        switch (mode) {
            case Labs.Core.LabMode.Edit:
                if (_lab) {
                    log("td: lab done");
                    _lab.done(function (err, unused) {
                        _lab = undefined;
                        switchMode(mode);
                    });
                }
                else {
                    Labs.editLab(function (err, labEditor) {
                        if (err)
                            return handleError(err);
                        _editor = labEditor;
                        log("td: editor opened");
                        window.addEventListener("message", receiveEditorMessage, false);
                        loadStoreOrApp();
                        updateChrome();
                    });
                }
                break;
            case Labs.Core.LabMode.View:
                if (_editor) {
                    log("td: editor done");
                    _editor.done(function (err, unused) {
                        _editor = undefined;
                        switchMode(mode);
                    });
                }
                else if (_lab) {
                    log("td: restarting lab.");
                    _lab.done(function (err, unused) {
                        _lab = undefined;
                        switchMode(mode);
                    });
                }
                else {
                    Labs.takeLab(function (err, lab) {
                        if (err)
                            return handleError(err);
                        _lab = lab;
                        log('td: lab loaded');
                        window.addEventListener("message", receiveViewMessage, false);
                        loadStoreOrApp();
                    });
                }
                break;
            default:
                log("unknown mode: " + mode);
        }
    }
    TDev.switchMode = switchMode;
    function activate() {
        log("td: activate");
        _isPreviewMode = false;
        updateChrome();
        return;
        if (_lab) {
            var comp = _lab.components[0];
            if (comp && comp.component.data) {
                var data = comp.component.data;
                log("td: starting " + data.data.id);
                window.addEventListener("message", receiveViewMessage, false);
                var url = getAppUrl(data);
                setUrl(url);
            }
            else {
                log('td: no lab information');
                setUrl("");
            }
        }
        else {
            log('td: trying to activate lab, but lab not opened');
            return;
        }
    }
    TDev.activate = activate;
    function deactivate() {
        log("td: deactivate. Calling destroy");
        if (_onDeactivate == 0) {
            setUrl("");
            log("td: Destroy successful");
        }
        switch (_onDeactivate) {
            case 0:
                setUrl("");
                log("td: Destroy successful");
                break;
            case 1:
                _onDeactivate = 2;
                postSuccess("deactivate");
                break;
        }
    }
    TDev.deactivate = deactivate;
    function log(msg) {
        if (console.log)
            console.log(msg);
    }
    TDev.log = log;
    function elt(name) {
        return document.getElementById(name);
    }
    TDev.elt = elt;
    function hide(name) {
        var el = elt(name);
        el.style.display = 'none';
    }
    TDev.hide = hide;
    function show(name) {
        var el = elt(name);
        el.style.display = '';
    }
    TDev.show = show;
    function init() {
        hide("edit");
        hide("preview");
        hide("another");
        TDev.elt("edit").onclick = function () {
            switchMode(Labs.Core.LabMode.Edit);
        };
        TDev.elt("preview").onclick = function () {
            _isPreviewMode = true;
            switchMode(Labs.Core.LabMode.View);
        };
        TDev.elt("another").onclick = function () {
            destroy();
        };
        log("td: onload");
        if (/dbg=1/.test(window.location.href)) {
            TDev._dbg = true;
            log("td: dbg mode");
        }
        if (/standAloneApp/.test(window.location.href)) {
            TDev._standAloneApp = true;
            log("td: stand alone app mode");
        }
        Labs.DefaultHostBuilder = function () {
            if (TDev._dbg) {
                log("td: labs dbg mode");
                return new Labs.PostMessageLabHost("test", parent, "*");
            }
            else {
                return new Labs.OfficeJSLabHost();
            }
        };
        log("td: connecting");
        Labs.connect(function (err, response) {
            if (err)
                return handleError(err);
            log("td: connected: " + response.mode);
            switchMode(response.mode);
            Labs.on(Labs.Core.EventTypes.ModeChanged, function (modeChangedEvent) {
                switchMode(Labs.Core.LabMode[modeChangedEvent.mode]);
            });
            Labs.on(Labs.Core.EventTypes.Activate, function () { return activate(); });
            Labs.on(Labs.Core.EventTypes.Deactivate, function () { return deactivate(); });
        });
    }
    TDev.init = init;
    function destroy() {
        _isPreviewMode = false;
        hide("edit");
        hide("preview");
        hide("another");
        if (currentMode() === Labs.Core.LabMode.View)
            switchMode(Labs.Core.LabMode.Edit);
        saveEditorConfiguration(undefined, undefined, undefined);
        loadStoreOrApp();
        updateChrome();
    }
    TDev.destroy = destroy;
})(TDev || (TDev = {}));
window.onload = function () {
    TDev.init();
};

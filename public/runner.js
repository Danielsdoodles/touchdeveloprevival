var __extends = this.__extends || function (d, b) {
    for (var p in b) if (b.hasOwnProperty(p)) d[p] = b[p];
    function __() { this.constructor = d; }
    __.prototype = b.prototype;
    d.prototype = new __();
};
var TDev;
(function (TDev) {
    TDev.runnerHost = null;
    var RunnerHost = (function (_super) {
        __extends(RunnerHost, _super);
        function RunnerHost() {
            _super.call(this);
            var script = TDev.precompiledScript;
            this.currentRt = new TDev.Runtime();
            this.currentRt.devMode = false;
        }
        RunnerHost.prototype.runAsync = function () {
            RunnerSettings.reportLaunch();
            TDev.SizeMgr.applySizes();
            var rt = this.currentRt;
            var cs = new TDev.CompiledScript();
            cs.initFromPrecompiled();
            if (!cs.baseScriptId)
                cs.baseScriptId = cs.scriptId;
            if (!cs.scriptTitle)
                cs.scriptTitle = window.webAppName;
            rt.initFrom(cs);
            rt.setHost(this);
            this.showWall();
            rt.initPageStack();
            rt.applyPageAttributes();
            TDev.SizeMgr.applySizes();
            this.runMain = function () {
                var fn = cs.actionsByName[cs.mainActionName];
                if (cs.pagesByName[cs.mainActionName] !== undefined) {
                    fn = TDev.Runtime.syntheticFrame(function (s) { return s.rt.postAutoPage("this", cs.mainActionName); });
                }
                rt.run(fn, null);
            };
            this.runMain();
            return TDev.Promise.as();
        };
        RunnerHost.prototype.notifyHideWall = function () {
            this.runMain();
        };
        RunnerHost.prototype.agreeTermsOfUseAsync = function () {
            return RunnerSettings.agreeTermsAsync();
        };
        return RunnerHost;
    })(TDev.RuntimeHostBase);
    TDev.RunnerHost = RunnerHost;
    function initEditor() {
        TDev.SizeMgr.earlyInit();
        document.onkeypress = TDev.Util.catchErrors("documentKeyPress", function (e) { return TDev.KeyboardMgr.instance.processKey(e); });
        document.onkeydown = TDev.Util.catchErrors("documentKeyDown", function (e) { return TDev.KeyboardMgr.instance.processKey(e); });
        document.onkeyup = TDev.Util.catchErrors("documentKeyUp", function (e) { return TDev.KeyboardMgr.instance.keyUp(e); });
        document.onselectstart = function () {
            return false;
        };
        window.onunload = function () {
        };
        function saveState() {
            TDev.Ticker.saveCurrent();
            TDev.RT.Perf.saveCurrentAsync().done();
        }
        window.tdevSaveState = saveState;
        var e = TDev.elt("loading");
        if (e)
            e.removeSelf();
        var r = TDev.divId("scriptEditor", null, TDev.divId("wallOverlay", null));
        TDev.elt("root").appendChild(r);
    }
    function initWebRunnerApis() {
        TDev.RT.ApiManager.bingMapsKey = 'AsnQk63tYReqttLHcIL1RUsc_0h0BwCOib6j0Zvk8QjWs4FQjM9JRM9wEKescphX';
        TDev.RT.ArtCache.enabled = false;
        TDev.RT.ApiManager.getKeyAsync = function (url) {
            return TDev.Promise.as(undefined);
        };
        TDev.RT.BingServices.searchAsync = function (kind, query, loc) {
            return TDev.Promise.as([]);
        };
        if (!TDev.Browser.webRunner) {
            TDev.RT.Sound.patchLocalArtUrl = function (url) {
                if (/\.\/art\//.test(url) && !/\.(wav|m4a)\?a=/.test(url)) {
                    url = url + (TDev.Browser.audioWav ? '.wav' : '.m4a') + "?a=" + window.webAppGuid;
                    url = TDev.Util.toAbsoluteUrl(url);
                    TDev.Util.log('patched local art sound: ' + url);
                }
                return url;
            };
            TDev.RT.Picture.patchLocalArtUrl = function (url) {
                if (/\.\/art\//.test(url) && !/\?a=/.test(url)) {
                    url += "?a=" + window.webAppGuid;
                    url = TDev.Util.toAbsoluteUrl(url);
                    TDev.Util.log('patched local art picture: ' + url);
                }
                return url;
            };
        }
        if (TDev.Browser.webAppImplicit) {
            var auth = TDev.Cloud.authenticateAsync;
            TDev.Cloud.authenticateAsync = function (reason) {
                if (reason == "leaderboard")
                    return TDev.Promise.as(!TDev.Cloud.isAccessTokenExpired());
                return auth(reason);
            };
        }
    }
    function initCompiledApp() {
        TDev.RuntimeSettings.askSourceAccess = false;
        TDev.Cloud.authenticateAsync = function (reason) { return TDev.Promise.as(true); };
        TDev.RT.ArtCache.enabled = false;
        TDev.RT.ApiManager.getKeyAsync = function (url) { return TDev.Promise.as(TDev.RT.ApiManager.keys[url] || undefined); };
        TDev.RT.BingServices.searchAsync = function (kind, query, loc) {
            if (!TDev.RT.ApiManager.bingSearchKey) {
                TDev.RT.Time.log('Missing API Key for Bing search. Please edit /js/apikeys.js.');
                return TDev.Promise.as([]);
            }
            var url = 'https://api.datamarket.azure.com/Bing/Search/v1/' + encodeURIComponent(kind) + "?Adult='Strict'&Query=" + encodeURIComponent("'" + query + "'");
            if (loc) {
                url += '&Latitude=' + encodeURIComponent(loc.latitude().toString()) + '&Longitude=' + encodeURIComponent(loc.longitude().toString());
            }
            var request = TDev.RT.WebRequest.mk(url, undefined);
            request.set_credentials('', TDev.RT.ApiManager.bingSearchKey);
            return request.sendAsync().then(function (response) {
                var r = [];
                var feed = TDev.RT.Web.feed(response.content());
                for (var i = 0; i < feed.count(); ++i) {
                    var msg = feed.at(i);
                    var kind = msg.title();
                    var values = msg.values();
                    if (/^webresult$/i.test(kind)) {
                        r.push({
                            name: values.at('Title'),
                            url: values.at('Url'),
                            thumbUrl: null,
                            web: values.at('DisplayUrl')
                        });
                    }
                    else if (/^imageresult$/i.test(kind)) {
                        r.push({
                            name: values.at('Title'),
                            url: values.at('MediaUrl'),
                            thumbUrl: null,
                            web: values.at('Url')
                        });
                    }
                    else if (/^newsresult/i.test(kind)) {
                        var dt = Date.parse(values.at('Date'));
                        r.push({
                            name: values.at('Title') + ' - ' + values.at('Source') + ' - ' + TDev.Util.timeSince(dt),
                            url: values.at('Url'),
                            thumbUrl: null,
                            web: null
                        });
                    }
                }
                return r;
            });
        };
        TDev.RT.Languages.translate = function translate(source_lang, target_lang, text, r) {
            TDev.Util.log('translate: called');
            if (!target_lang) {
                TDev.RT.Time.log('languages->translate: no target language');
                r.resumeVal(undefined);
                return;
            }
            if (!text || source_lang === target_lang) {
                r.resumeVal(text);
                return;
            }
            if (!TDev.RT.ApiManager.microsoftTranslatorKey) {
                TDev.RT.Time.log('Missing Microsoft Translator API Key.');
                r.resumeVal(undefined);
                return;
            }
            TDev.Util.log('translating text...');
            var url = 'https://api.datamarket.azure.com/Bing/MicrosoftTranslator/v1/Translate?' + 'Text=%27' + encodeURIComponent(text) + "%27" + '&To=%27' + encodeURIComponent(target_lang) + "%27";
            if (source_lang)
                url += '&From=%27' + encodeURIComponent(source_lang) + "%27";
            TDev.RT.Time.log('languages->translate: sending request');
            var request = TDev.RT.WebRequest.mk(url, undefined);
            request.set_credentials('', TDev.RT.ApiManager.microsoftTranslatorKey);
            request.sendAsync().done(function (response) {
                var translated = TDev.RT.Web.feed(response.content());
                if (translated && translated.count() > 0) {
                    var tr = translated.at(0);
                    var rts = tr.values().at('Text');
                    r.resumeVal(rts);
                    return;
                }
                r.resumeVal(undefined);
            }, function (e) {
                TDev.RT.Time.log('error while translating');
                r.resumeVal(undefined);
            });
        };
        TDev.RT.Languages.detect_language = function detect_language(text, r) {
            if (!text) {
                r.resumeVal(undefined);
                return;
            }
            if (!TDev.RT.ApiManager.microsoftTranslatorKey) {
                TDev.RT.Time.log('Missing Microsoft Translator API Key. Please edit /js/apikeys.js.');
                r.resumeVal(undefined);
                return;
            }
            var url = 'https://api.datamarket.azure.com/Bing/MicrosoftTranslator/v1/Detect?' + 'Text=%27' + encodeURIComponent(text) + "%27";
            var request = TDev.RT.WebRequest.mk(url, undefined);
            request.set_credentials('', TDev.RT.ApiManager.microsoftTranslatorKey);
            request.sendAsync().done(function (response) {
                var translated = TDev.RT.Web.feed(response.content());
                if (translated && translated.count() > 0) {
                    var tr = translated.at(0);
                    var code = tr.values().at('Code');
                    r.resumeVal(code);
                    return;
                }
                r.resumeVal(undefined);
            }, function (e) {
                TDev.RT.Time.log('error while detecting language');
                r.resumeVal(undefined);
            });
        };
        TDev.RT.MicrosoftTranslator.speak = function (lang, text) {
            if (lang.length == 0 || text.length == 0)
                return undefined;
            if (!TDev.RT.ApiManager.microsoftTranslatorClientId || !TDev.RT.ApiManager.microsoftTranslatorClientSecret) {
                TDev.RT.Time.log('Missing Microsoft Translator Client ID and Client Secret. Please edit /js/apikeys.js.');
                return undefined;
            }
            var url = 'http://api.microsofttranslator.com/V2/Http.svc/Speak?' + 'language=' + encodeURIComponent(lang) + '&text=' + encodeURIComponent(text) + '&format=' + encodeURIComponent('audio/mp3') + '&options=MaxQuality';
            var snd = TDev.RT.Sound.mk(url, 2 /* MicrosoftTranslator */, 'audio/mp4');
            return snd;
        };
    }
    function initAsync() {
        return init2Async();
    }
    function init2Async() {
        TDev.Ticker.disable();
        TDev.tick(1 /* mainInit */);
        TDev.Util.initHtmlExtensions();
        TDev.Util.initGenericExtensions();
        initEditor();
        TDev.RT.RTValue.initApis();
        if (TDev.Browser.webRunner)
            initWebRunnerApis();
        else if (TDev.Browser.isCompiledApp)
            initCompiledApp();
        var h = new TDev.HistoryMgr();
        window.addEventListener("hashchange", TDev.Util.catchErrors("hashchange", function (ev) {
            h.hashChange();
        }), false);
        window.addEventListener("popstate", TDev.Util.catchErrors("popState", function (ev) {
            if (h.popState) {
                h.popState(ev);
            }
        }), false);
        TDev.runnerHost = new RunnerHost();
        TDev.runnerHost.currentGuid = window.webAppGuid || "6B4CD5BD-8C23-458D-9422-E329520060AE";
        window.addEventListener("resize", TDev.Util.catchErrors("windowResize", function () {
            TDev.SizeMgr.applySizes();
            TDev.runnerHost.currentRt.forcePageRefresh();
            TDev.runnerHost.publishSizeUpdate();
        }));
        return TDev.runnerHost.runAsync();
    }
    function initJs() {
        window.onload = TDev.Util.catchErrors("windowOnLoad", function () {
            initAsync().done();
        });
    }
    function globalInit() {
        window.onerror = function (errMsg, url, lineNumber) {
            TDev.Util.log("error " + lineNumber + ":" + errMsg);
            return false;
        };
        if (TDev.isWebserviceOnly) {
            TDev.Util.navigateInWindow(window.errorUrl + "#webservice");
            return;
        }
        var cfg = window.tdConfig;
        if (cfg)
            Object.keys(cfg).forEach(function (k) { return TDev.Cloud.config[k] = cfg[k]; });
        window.rootUrl = TDev.Cloud.config.rootUrl;
        TDev.Browser.isCompiledApp = true;
        TDev.Browser.detect();
        TDev.Ticker.fillEditorInfoBugReport = function (b) {
            try {
                b.currentUrl = "runner";
                b.scriptId = "";
                b.userAgent = TDev.Browser.isNodeJS ? "node" : window.navigator.userAgent;
                b.resolution = "";
            }
            catch (e) {
            }
        };
        TDev.Runtime.initialUrl = document.URL;
        if (TDev.Browser.isNodeJS) {
            if (TDev.RT.Node)
                (TDev.RT.Node).setup();
        }
        else if (TDev.Browser.inCordova) {
            TDev.RT.Cordova.setup(function () { return initAsync().done(); });
        }
        else {
            initJs();
        }
    }
    TDev.globalInit = globalInit;
    var RunnerSettings;
    (function (RunnerSettings) {
        var _appid = undefined;
        var _storeid = undefined;
        RunnerSettings.showTermsOfUse = false;
        RunnerSettings.showFeedback = false;
        RunnerSettings.showSettings = false;
        RunnerSettings.privacyStatement = "";
        RunnerSettings.privacyStatementUrl = "";
        RunnerSettings.termsOfUse = "";
        RunnerSettings.termsOfUseUrl = "";
        RunnerSettings.title = "";
        RunnerSettings.author = "";
        RunnerSettings.description = "";
        RunnerSettings.isGame = false;
        function agreeTermsAsync() {
            TDev.Util.log('checking agreed terms...');
            if (!RunnerSettings.termsOfUseUrl && !RunnerSettings.privacyStatementUrl)
                return TDev.Promise.as();
            var agreed = !!TDev.RuntimeSettings.readSetting("td.agreed.termsofuse");
            if (agreed)
                return TDev.Promise.as();
            TDev.Util.log('asking user to agree terms...');
            return new TDev.Promise(function (onSuccess, onError, onProgress) {
                var m = new TDev.ModalDialog();
                m.onDismiss = function () {
                    TDev.RuntimeSettings.storeSetting("td.agreed.termsofuse", true);
                    onSuccess(undefined);
                };
                m.canDismiss = false;
                m.fullWhite();
                m.addHTML("<div class='wall-dialog-body'>To use this app, you must agree to the <a href='" + RunnerSettings.termsOfUseUrl + "'>Terms of use</a> and <a href='" + RunnerSettings.termsOfUseUrl + "'>Privacy Statement</a>.</div>");
                m.add(TDev.div('wall-dialog-buttons', TDev.HTML.mkButton(TDev.lf("I Agree"), function () {
                    m.canDismiss = true;
                    m.dismiss();
                })));
                m.show();
            });
        }
        RunnerSettings.agreeTermsAsync = agreeTermsAsync;
        function showPrivacyStatementDialog() {
            var m = new TDev.ModalDialog();
            m.add(TDev.div('wall-dialog-header', TDev.lf("privacy statement")));
            m.add(TDev.div('wall-dialog-body', RunnerSettings.privacyStatement));
            m.setScroll();
            m.addOk();
            m.show();
        }
        RunnerSettings.showPrivacyStatementDialog = showPrivacyStatementDialog;
        function showTermsOfUseDialog() {
            var m = new TDev.ModalDialog();
            m.add(TDev.div('wall-dialog-header', TDev.lf("terms of use")));
            m.add(TDev.div('wall-dialog-body', RunnerSettings.termsOfUse));
            m.setScroll();
            m.addOk();
            m.show();
        }
        RunnerSettings.showTermsOfUseDialog = showTermsOfUseDialog;
        function showAboutDialog() {
            var m = new TDev.ModalDialog();
            m.add(TDev.div('wall-dialog-header', TDev.lf("about")));
            m.add(TDev.div('wall-dialog-body', RunnerSettings.title));
            m.add(TDev.div('wall-dialog-body', TDev.lf("by {0}", RunnerSettings.author)));
            m.add(TDev.div('wall-dialog-body', RunnerSettings.description));
            m.setScroll();
            m.addOk();
            m.show();
        }
        RunnerSettings.showAboutDialog = showAboutDialog;
        function showSettingsDialog() {
            var locationcb = TDev.HTML.mkCheckBox(TDev.lf("access and use your location"), function (b) { return TDev.RuntimeSettings.setLocation(b); }, TDev.RuntimeSettings.location());
            var soundcb = TDev.HTML.mkCheckBox(TDev.lf("sounds"), function (b) { return TDev.RuntimeSettings.setSounds(b); }, TDev.RuntimeSettings.sounds());
            var m = new TDev.ModalDialog();
            m.add(TDev.div('wall-dialog-header', TDev.lf("settings")));
            m.add(TDev.div('wall-dialog-body', locationcb));
            m.add(TDev.div('wall-dialog-body', soundcb));
            m.addOk();
            m.show();
        }
        RunnerSettings.showSettingsDialog = showSettingsDialog;
        var _launchReported = false;
        function reportLaunch() {
            if (_appid && window.navigator.onLine && !_launchReported) {
                TDev.RT.Bazaar.storeidAsync().done(function (sid) {
                    if (sid) {
                        var url = TDev.Cloud.getPrivateApiUrl("app/" + encodeURIComponent(_appid) + "/" + encodeURIComponent(userid()) + "/launch/" + encodeURIComponent(sid) + "?store=" + encodeURIComponent(_storeid));
                        TDev.Util.log('runner: report launch ' + url);
                        var req = TDev.RT.WebRequest.mk(url, undefined);
                        req.show_notifications(false);
                        req.sendAsync().done(function () {
                            _launchReported = true;
                        }, function (e) {
                            TDev.Util.log('runner: launch report failed');
                        });
                    }
                }, function (e) {
                });
            }
        }
        RunnerSettings.reportLaunch = reportLaunch;
        function launch(appid, storeid) {
            _appid = appid || "invalid";
            _storeid = storeid || "unknown";
            RunnerSettings.reportLaunch();
            TDev.RT.Bazaar.loadLeaderboardItemsAsync = function (scriptId) {
                return TDev.Promise.as([]);
            };
            TDev.RT.Bazaar.leaderboard_score = function (r) {
                if (window.navigator.onLine && (TDev.Browser.webRunner || TDev.Browser.webAppImplicit)) {
                    var url = TDev.Cloud.getPrivateApiUrl("app/" + encodeURIComponent(_appid) + "/" + encodeURIComponent(userid()) + "/leaderboardscored");
                    var req = TDev.RT.WebRequest.mk(url, undefined);
                    req.sendAsync().done(function (resp) {
                        updateScoreFromResponse(resp.content_as_json());
                        r.resumeVal(RunnerSettings.score());
                    }, function (e) { return r.resumeVal(RunnerSettings.score()); });
                }
                else
                    r.resumeVal(RunnerSettings.score());
            };
            TDev.RT.Bazaar.post_leaderboard_score = function (score, r) {
                var curr = RunnerSettings.score();
                if (score < curr) {
                    r.resume();
                }
                else {
                    setScore(score);
                    if (window.navigator.onLine && (TDev.Browser.webRunner || TDev.Browser.webAppImplicit)) {
                        var url = TDev.Cloud.getPrivateApiUrl("app/" + encodeURIComponent(_appid) + "/" + encodeURIComponent(userid()) + "/leaderboard");
                        var req = TDev.RT.WebRequest.mk(url, undefined);
                        req.set_method('post');
                        req.set_content(JSON.stringify({ kind: "leaderboardscore", score: score }));
                        req.sendAsync().done(function (resp) {
                            updateScoreFromResponse(resp.content_as_json());
                            r.resume();
                        }, function (e) { return r.resume(); });
                    }
                    else {
                        r.resume();
                    }
                }
            };
            TDev.RT.Bazaar.post_leaderboard_to_wall = function (r) {
                if (!TDev.Browser.webRunner && !TDev.Browser.webAppImplicit) {
                    TDev.RT.App.restart("", r);
                    return;
                }
                var leaderboardDiv = TDev.div('item', [TDev.div('item-title', TDev.lf("leaderboards"))]);
                var rt = r.rt;
                if (window.navigator.onLine) {
                    r.progress(TDev.lf("Loading leaderboards..."));
                    var url = TDev.Cloud.getPrivateApiUrl("app/" + encodeURIComponent(_appid) + "/" + encodeURIComponent(userid()) + "/leaderboard");
                    var request = TDev.RT.WebRequest.mk(url, undefined);
                    request.sendAsync().done(function (response) {
                        var json = response.content_as_json();
                        if (json) {
                            var items = json.field('items');
                            if (items) {
                                for (var i = 0; i < items.count(); ++i) {
                                    var item = items.at(i);
                                    if (item.string('kind') === 'leaderboardscore') {
                                        var userid = item.string('userid');
                                        var username = item.string('username');
                                        var userscore = (item.number('score') || 0).toString();
                                        var time = TDev.Util.timeSince(item.number('time'));
                                        var imgDiv = TDev.div('leaderboard-img');
                                        imgDiv.innerHTML = TDev.Util.svgGravatar(userid);
                                        var scoreDiv = TDev.div('item leaderboard-item', [
                                            imgDiv,
                                            TDev.div('leaderboards-score', userscore),
                                            TDev.div('leaderboard-center', [
                                                TDev.div('item-title', username),
                                                TDev.div('item-subtle', time)
                                            ])
                                        ]);
                                        leaderboardDiv.appendChild(scoreDiv);
                                    }
                                }
                            }
                        }
                        rt.postBoxedHtml(leaderboardDiv, rt.current.pc);
                        r.resume();
                    });
                }
                else {
                    rt.postText(TDev.lf("Please connect to internet to see the leaderboard."), rt.current.pc);
                    r.resume();
                }
            };
        }
        RunnerSettings.launch = launch;
        function updateScoreFromResponse(response) {
            if (response) {
                var score = response.number('score');
                if (score)
                    RunnerSettings.setScore(score);
            }
        }
        function score() {
            return Number(TDev.RuntimeSettings.readSetting("td.score") || 0);
        }
        RunnerSettings.score = score;
        function setScore(score) {
            if (score > RunnerSettings.score())
                TDev.RuntimeSettings.storeSetting("td.score", score);
        }
        RunnerSettings.setScore = setScore;
        function userid() {
            var userid = TDev.RuntimeSettings.readSetting("td.userid");
            if (!userid) {
                userid = TDev.Util.guidGen();
                TDev.RuntimeSettings.storeSetting("td.userid", userid);
            }
            return userid;
        }
        RunnerSettings.userid = userid;
    })(RunnerSettings = TDev.RunnerSettings || (TDev.RunnerSettings = {}));
})(TDev || (TDev = {}));
TDev.globalInit();

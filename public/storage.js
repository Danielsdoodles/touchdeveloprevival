var TDev;
(function (TDev) {
    var ScriptCache;
    (function (ScriptCache) {
        function log(s) {
            TDev.Util.log("ScriptCache: " + s);
        }
        var getScriptCacheTableAsync = function () { return TDev.Storage.getTableAsync("ScriptCache"); };
        function scriptSource(text) {
            return function (id) {
                if (!id)
                    return TDev.Promise.as(text);
                else
                    return getScriptAsync(id);
            };
        }
        ScriptCache.scriptSource = scriptSource;
        function snapshotCacheAsync(storage) {
            return getScriptCacheTableAsync().then(function (table) { return table.getKeysAsync().then(function (keys) {
                keys = keys.filter(function (s) { return /^id-/.test(s); });
                return table.getItemsAsync(keys).then(function (v) {
                    storage.scriptCache = v;
                });
            }); });
        }
        ScriptCache.snapshotCacheAsync = snapshotCacheAsync;
        function restoreCacheAsync(storage) {
            if (!storage.scriptCache)
                return TDev.Promise.as();
            return getScriptCacheTableAsync().then(function (table) { return table.setItemsAsync(storage.scriptCache); });
        }
        ScriptCache.restoreCacheAsync = restoreCacheAsync;
        function forceUpdateId(id) {
            var libCache = TDev.shippedLibraryCache;
            return !libCache ? id : libCache.updates[id] || id;
        }
        ScriptCache.forceUpdateId = forceUpdateId;
        function forcedUpdate(id) {
            var libCache = TDev.shippedLibraryCache;
            if (!libCache)
                return null;
            if (libCache && libCache.updates.hasOwnProperty(id)) {
                id = libCache.updates[id];
                return { json: libCache.json[id], text: libCache.text[id] };
            }
            return null;
        }
        ScriptCache.forcedUpdate = forcedUpdate;
        function shippedLibrariesJson() {
            var libCache = TDev.shippedLibraryCache;
            return libCache ? libCache.json : undefined;
        }
        ScriptCache.shippedLibrariesJson = shippedLibrariesJson;
        function getScriptAsync(id) {
            if (!TDev.Util.check(!!id))
                return TDev.Promise.as("");
            var libCache = TDev.shippedLibraryCache;
            if (libCache && libCache.text.hasOwnProperty(id))
                return TDev.Promise.as(libCache.text[id]);
            return getScriptCacheTableAsync().then(function (table) { return table.getValueAsync("id-" + id); }).then(function (value) {
                if (typeof value === "string") {
                    log("cache hit: " + id);
                    return value;
                }
                log("cache miss: " + id);
                return TDev.Cloud.getScriptTextAsync(id).then(function (value) { return getScriptCacheTableAsync().then(function (table) {
                    if (!value)
                        return value;
                    var items = {};
                    items["id-" + id] = value;
                    return table.setItemsAsync(items).then(function () { return value; });
                }); }, function (err) {
                    if (err.status != 404) {
                        TDev.Util.reportError("getScriptAsync", err, false);
                        return null;
                    }
                    return "";
                });
            });
        }
        ScriptCache.getScriptAsync = getScriptAsync;
    })(ScriptCache = TDev.ScriptCache || (TDev.ScriptCache = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    var World;
    (function (World) {
        function log(s) {
            TDev.Util.log("World: " + s);
        }
        World.log = log;
        World.getScriptMeta;
        World.sanitizeScriptTextForCloud;
        World.waitForUpdate = function (id) { return false; };
        World.disableMerge = true;
        World.newHeaderCallbackAsync = function (h, state) { return TDev.Promise.as(); };
        World.incomingHeaderAsync = function (guid) { return TDev.Promise.as(); };
        var currentUserInfo = null;
        var currentUserPromise = new TDev.PromiseInv();
        var localStorage = window.localStorage;
        var getIndexTablePromise = function () { return TDev.Storage.getTableAsync("Index"); };
        var getScriptsTablePromise = function () { return TDev.Storage.getTableAsync("Scripts"); };
        var getTracesTablePromise = function () { return TDev.Storage.getTableAsync("Traces"); };
        function getHeader(body) {
            var x = JSON.parse(JSON.stringify(body));
            delete x.script;
            return x;
        }
        function removeInstalledAsync(indexTable, scriptsTable, guid) {
            var headerItem = {};
            headerItem[guid] = undefined;
            var bodyItem = {};
            bodyItem[guid + "-script"] = undefined;
            bodyItem[guid + "-scriptState"] = undefined;
            bodyItem[guid + "-scriptVersionInCloud"] = undefined;
            return TDev.Promise.join([indexTable.setItemsAsync(headerItem), scriptsTable.setItemsAsync(bodyItem)]);
        }
        var pendingMetaItems = [];
        function setUnInstalledAsync(indexTable, scriptsTable, header) {
            return setInstalledAsync(indexTable, scriptsTable, uninstall(header), 0, 0, 0, 0);
        }
        function setInstalledAsync(indexTable, scriptsTable, header, script, editorState, scriptState, cloudScriptVersion) {
            var headerItem = {};
            if (script && !header.editor && (!header.meta || header.meta.comment === undefined)) {
                header.meta = World.getScriptMeta(script);
                if (TDev.Cloud.lite) {
                    pendingMetaItems.push({
                        guid: header.guid,
                        meta: header.meta
                    });
                }
            }
            if (header.editor && (!header.meta || !header.meta.name)) {
                TDev.Util.log("ERROR pre-condition not met for [setInstalledAsync]; bailing");
                return TDev.Promise.as();
            }
            if (header.meta)
                header.name = header.meta.name;
            headerItem[header.guid] = JSON.stringify(header);
            var bodyItem = {};
            if (script != null)
                bodyItem[header.guid + "-script"] = typeof script === "string" ? script : undefined;
            if (editorState != null)
                bodyItem[header.guid + "-editorState"] = typeof editorState === "string" ? editorState : undefined;
            if (scriptState !== null)
                bodyItem[header.guid + "-scriptState"] = typeof scriptState === "string" ? scriptState : undefined;
            if (cloudScriptVersion != null)
                bodyItem[header.guid + "-scriptVersionInCloud"] = typeof cloudScriptVersion === "string" ? cloudScriptVersion : undefined;
            log(header.guid + "/" + header.scriptId + ": " + header.name + " save with base " + header.scriptVersion.baseSnapshot);
            return TDev.Promise.join([indexTable.setItemsAsync(headerItem), scriptsTable.setItemsAsync(bodyItem)]);
        }
        function setCloudScriptVersionAsync(scriptsTable, guid, cloudScriptVersion) {
            var bodyItem = {};
            bodyItem[guid + "-scriptVersionInCloud"] = typeof cloudScriptVersion === "string" ? cloudScriptVersion : undefined;
            return scriptsTable.setItemsAsync(bodyItem);
        }
        function mergeJSON(base, local, server) {
            Object.keys(server).forEach(function (k) {
                if (server[k] && typeof server[k] === "object" && local[k] && typeof local[k] == "object")
                    local[k] = mergeJSON(base[k] || {}, local[k], server[k]);
                else if (!local.hasOwnProperty(k) || base[k] === local[k])
                    local[k] = server[k];
            });
            return local;
        }
        World.mergeJSON = mergeJSON;
        function mergeEditorStates(base, local, server) {
            return JSON.stringify(mergeJSON(JSON.parse(base || "{}"), JSON.parse(local || "{}"), JSON.parse(server || "{}")));
        }
        World.mergeScripts = function (base, local, server) { return local; };
        function getScriptBlobAsync(snapshotId) {
            return TDev.Util.httpGetJsonAsync(TDev.Cloud.config.workspaceUrl + snapshotId);
        }
        World.getScriptBlobAsync = getScriptBlobAsync;
        function downloadInstalledAsync(indexTable, scriptsTable, header) {
            log(header.guid + "/" + header.scriptId + ": " + header.name + " is newer");
            if (TDev.Cloud.lite) {
                var theirs;
                var baseVer;
                var currVer;
                var hd;
                var skipMsg = false;
                return getScriptBlobAsync(header.scriptVersion.baseSnapshot).then(function (v) { return theirs = v; }).then(function () { return World.incomingHeaderAsync(header.guid); }).then(function () { return indexTable.getValueAsync(header.guid); }).then(function (str) { return hd = str ? JSON.parse(str) : null; }).then(function () {
                    var touch = function () {
                        header.scriptVersion.instanceId = TDev.Cloud.getWorldId();
                        header.scriptVersion.time = getCurrentTime();
                        header.scriptVersion.version++;
                        header.status = "unpublished";
                    };
                    if (hd && hd.scriptVersion.instanceId != "cloud" && hd.scriptVersion.baseSnapshot && hd.scriptVersion.baseSnapshot != header.scriptVersion.baseSnapshot) {
                        if (World.disableMerge) {
                            touch();
                            skipMsg = true;
                            return { script: null, editorState: null };
                        }
                        log(header.guid + "/" + header.scriptId + ": " + header.name + " merging based on " + hd.scriptVersion.baseSnapshot);
                        return getScriptBlobAsync(hd.scriptVersion.baseSnapshot).then(function (r) {
                            baseVer = r;
                        }).then(function () { return World.incomingHeaderAsync(header.guid); }).then(function () { return scriptsTable.getItemsAsync([header.guid + "-script", header.guid + "-editorState"]); }).then(function (r) {
                            currVer = { script: r[header.guid + "-script"], editorState: r[header.guid + "-editorState"] };
                        }).then(function () {
                            if (header.editor) {
                                var ret = {
                                    script: currVer.script,
                                    editorState: currVer.editorState,
                                    extra: {
                                        theirs: {
                                            scriptText: theirs.script,
                                            editorState: theirs.editorState,
                                            baseSnapshot: header.scriptVersion.baseSnapshot,
                                            metadata: header.meta,
                                        },
                                        base: {
                                            scriptText: baseVer.script,
                                            editorState: baseVer.editorState,
                                            baseSnapshot: hd.scriptVersion.baseSnapshot,
                                            metadata: hd.meta,
                                        },
                                    }
                                };
                                var newVersion = header.scriptVersion.baseSnapshot;
                                header = hd;
                                header.pendingMerge = newVersion;
                                return ret;
                            }
                            else {
                                touch();
                                return {
                                    script: World.mergeScripts(baseVer.script, currVer.script, theirs.script),
                                    editorState: mergeEditorStates(baseVer.editorState, currVer.editorState, theirs.editorState),
                                };
                            }
                        });
                    }
                    else {
                        return theirs;
                    }
                }).then(function (resp) { return setInstalledAsync(indexTable, scriptsTable, header, resp.script, resp.editorState, null, JSON.stringify(resp.extra || {})); }).then(function () { return World.newHeaderCallbackAsync(header, skipMsg ? "skippedMerge" : "downloaded"); }).then(function () { return header.scriptVersion.instanceId == "cloud" ? TDev.Promise.as() : uploadInstalledAsync(indexTable, scriptsTable, header); });
            }
            return TDev.Cloud.getUserInstalledBodyAsync(header.guid).then(function (installedBodies) {
                var body = undefined;
                installedBodies.bodies.forEach(function (b) {
                    if (b.guid == header.guid)
                        body = b;
                });
                if (body) {
                    var cloudScriptVersion = JSON.stringify(header.scriptVersion);
                    if (body.status == "published")
                        return TDev.ScriptCache.getScriptAsync(body.scriptId).then(function (script) { return script == null ? TDev.Promise.as() : script == "" ? setUnInstalledAsync(indexTable, scriptsTable, getHeader(body)) : setInstalledAsync(indexTable, scriptsTable, getHeader(body), script, body.editorState, null, cloudScriptVersion); });
                    else if (body.script == "")
                        return setUnInstalledAsync(indexTable, scriptsTable, getHeader(body));
                    else
                        return setInstalledAsync(indexTable, scriptsTable, getHeader(body), body.script, body.editorState, null, cloudScriptVersion);
                }
                else
                    return removeInstalledAsync(indexTable, scriptsTable, header.guid);
            });
        }
        function publishInstalledAsync(indexTable, scriptsTable, header) {
            log(header.guid + "/" + header.scriptId + ": " + header.name + " is to be published");
            var hidden = header.publishAsHidden;
            return indexTable.getValueAsync(header.guid).then(function (resp) {
                header = JSON.parse(resp);
            }).then(function () { return TDev.Cloud.postUserInstalledPublishAsync(header.guid, hidden, JSON.stringify(header.scriptVersion), header.meta); }).then(function (installedBodies) {
                var body = undefined;
                installedBodies.bodies.forEach(function (b) {
                    if (b.guid == header.guid)
                        body = b;
                });
                if (!body)
                    return undefined;
                var cloudScriptVersion = JSON.stringify(header.scriptVersion);
                var hd = getHeader(body);
                return setInstalledAsync(indexTable, scriptsTable, hd, body.script || null, body.editorState || null, null, cloudScriptVersion).then(function () { return World.newHeaderCallbackAsync(hd, "published"); }).then(function () { return []; });
            }).then(function (r) { return r; }, function (e) {
                if (e.status == 400) {
                    TDev.ModalDialog.info("cannot publish", TDev.lf("Your script '{0}' cannot be published. Error message: {1:not available}", header.name, e.errorMessage));
                    getInstalledHeaderAsync(header.guid).then(function (header) {
                        if (header.status == "tobepublished") {
                            header.status = "unpublished";
                            return setInstalledAsync(indexTable, scriptsTable, header, null, null, null, null);
                        }
                        else
                            return TDev.Promise.as();
                    }).done();
                }
                throw e;
            });
        }
        function uploadInstalledAsync(indexTable, scriptsTable, header) {
            var conservativeVersion = JSON.stringify(header.scriptVersion);
            log(header.guid + "/" + header.scriptId + ": " + header.name + " is dirty, attempting to save version " + conservativeVersion);
            if (header.pendingMerge) {
                log(header.guid + "/" + header.scriptId + ": " + header.name + " is pending merge resolution, skipping");
                return TDev.Promise.as();
            }
            return TDev.Promise.join({
                script: scriptsTable.getValueAsync(header.guid + "-script"),
                editorState: scriptsTable.getValueAsync(header.guid + "-editorState")
            }).then(function (data) {
                var body = JSON.parse(JSON.stringify(header));
                if (!TDev.Cloud.lite && body.status == "published")
                    body.script = "";
                else if ((TDev.Cloud.lite && body.status == "published") || body.status == "unpublished" || body.status == "tobepublished") {
                    body.script = World.sanitizeScriptTextForCloud(data.script);
                    if (body.status == "tobepublished")
                        body.status = "unpublished";
                }
                else
                    body.script = undefined;
                body.editorState = data.editorState;
                if (TDev.Cloud.lite && World.disableMerge) {
                    body.scriptVersion.baseSnapshot = "*";
                }
                return TDev.Cloud.postUserInstalledAsync({ bodies: [body] }).then(function (resp) {
                    if (TDev.Cloud.lite && !resp.numErrors) {
                        var header = resp.headers[0];
                        if (!header.editor && body.script)
                            header.meta = World.getScriptMeta(body.script);
                        return getInstalledHeaderAsync(header.guid).then(function (h) {
                            var currentVersion = JSON.stringify(h.scriptVersion);
                            log("actually saving? version is now " + currentVersion);
                            if (currentVersion != conservativeVersion) {
                                h.scriptVersion.baseSnapshot = resp.headers[0].scriptVersion.baseSnapshot;
                                resp.retry = true;
                                return setInstalledAsync(indexTable, scriptsTable, h, null, null, null, null).then(function () { return resp; });
                            }
                            else {
                                return setInstalledAsync(indexTable, scriptsTable, header, null, null, null, null).then(function () { return resp; });
                            }
                        }).then(function (resp) { return World.newHeaderCallbackAsync(resp.headers[0], "uploaded").then(function () { return resp; }); });
                    }
                    return TDev.Promise.as(resp);
                });
            });
        }
        function recentUsesInstalledAsync(headers) {
            return TDev.Cloud.postUserInstalledAsync({ recentUses: headers.map(function (h) { return { guid: h.guid, recentUse: h.recentUse }; }) });
        }
        var syncVersion = undefined;
        var continuouslySyncVersion = undefined;
        var syncCount = 0;
        function cancelSync() {
            syncVersion = undefined;
        }
        World.cancelSync = cancelSync;
        function syncIsActive() {
            return !!syncVersion;
        }
        World.syncIsActive = syncIsActive;
        function cancelContinuouslySync() {
            if (continuouslySyncVersion) {
                continuouslySyncVersion = undefined;
                cancelSync();
            }
        }
        World.cancelContinuouslySync = cancelContinuouslySync;
        var updateCache = null;
        var addUpdates = {};
        World.onNewNotificationChanged = undefined;
        World._askEmail = false;
        World._askToEnableEmailNewsletter = false;
        World._askToEnableEmailNotifications = false;
        World._askToEnableNotifications = false;
        World._profileIndex = 0;
        World._profileCount = 0;
        function continuouslySyncAsync(m, onSyncedAsync) {
            if (onSyncedAsync === void 0) { onSyncedAsync = undefined; }
            if (continuouslySyncVersion)
                return TDev.Promise.as();
            return internalContinuouslySyncAsync(m, onSyncedAsync, continuouslySyncVersion = new Object());
        }
        World.continuouslySyncAsync = continuouslySyncAsync;
        function internalContinuouslySyncAsync(m, onSyncedAsync, myContinuouslySyncVersion) {
            var v = lastV;
            if (myContinuouslySyncVersion == continuouslySyncVersion && v)
                return syncAsync(false, v, m).then(function () {
                    var p = TDev.Promise.as();
                    if (myContinuouslySyncVersion == continuouslySyncVersion) {
                        if (onSyncedAsync && v != lastV)
                            p = p.then(function () { return onSyncedAsync(); });
                        p = p.then(function () { return TDev.Promise.delay(2000, function () { return internalContinuouslySyncAsync(m, onSyncedAsync, myContinuouslySyncVersion); }); });
                    }
                    return p;
                });
            else
                return TDev.Promise.as();
        }
        function getCurrentUserInfoAsync() {
            if (currentUserInfo)
                return TDev.Promise.as(currentUserInfo);
            else
                return currentUserPromise;
        }
        World.getCurrentUserInfoAsync = getCurrentUserInfoAsync;
        var lastV;
        function syncAsync(uploadRecentUses, v, m, onNotLoggedIn, onBadTime, onAskBeta, onAskSomething, onNoOtherAsk) {
            if (uploadRecentUses === void 0) { uploadRecentUses = true; }
            if (v === void 0) { v = undefined; }
            if (m === void 0) { m = false; }
            if (onNotLoggedIn === void 0) { onNotLoggedIn = undefined; }
            if (onBadTime === void 0) { onBadTime = undefined; }
            if (onAskBeta === void 0) { onAskBeta = undefined; }
            if (onAskSomething === void 0) { onAskSomething = undefined; }
            if (onNoOtherAsk === void 0) { onNoOtherAsk = undefined; }
            var totalCounter = TDev.RT.Perf.start("syncasync", true);
            var last = TDev.RT.Perf.start("startsync");
            function time(name) {
                if (!v)
                    TDev.RT.Perf.stop(last);
                last = TDev.RT.Perf.start(name);
            }
            if (syncCount > 0 && window.applicationCache.status == window.applicationCache.IDLE) {
                try {
                    window.applicationCache.update();
                }
                catch (e) {
                }
            }
            time("appcache");
            syncCount++;
            if (TDev.Cloud.isOffline()) {
                var message = TDev.lf("cannot sync - you appear to be offline");
                TDev.HTML.showProgressNotification(v ? undefined : message);
                return TDev.Promise.as(message);
            }
            time("isonline");
            var mySyncVersion = new Object();
            syncVersion = mySyncVersion;
            var canceled = TDev.Promise.wrapError("canceled");
            log("starting sync");
            localStorage.removeItem("editorScriptToSaveDirty");
            var pendingDownloads = 0;
            var pendingUploads = 0;
            var pendingPublishs = 0;
            var progress = function (deltaDownloads, deltaUploads, deltaPublishs) {
                if (syncVersion != mySyncVersion)
                    return;
                pendingDownloads += deltaDownloads;
                pendingUploads += deltaUploads;
                pendingPublishs += deltaPublishs;
                var a = [];
                if (pendingDownloads)
                    a.push(TDev.lf("{0} down", pendingDownloads));
                if (pendingUploads)
                    a.push(TDev.lf("{0} up", pendingUploads));
                if (pendingPublishs)
                    a.push(TDev.lf("{0} publish", pendingPublishs));
                var s = TDev.lf("syncing...");
                if (a.length > 0) {
                    s += " (" + a.join(", ") + ")";
                    TDev.HTML.showProgressNotification(s, false);
                }
            };
            progress(0, 0, 0);
            var tobepublished = [];
            var newerHeaders = [];
            var deletedHeaders = [];
            var uptodates = [];
            var dirtyHeaders = [];
            var askBeta = false;
            var askSomething = null;
            return (v ? TDev.Cloud.getUserInstalledLongAsync(v, m) : TDev.Cloud.getUserInstalledAsync()).then(function (installedHeaders) {
                if (syncVersion != mySyncVersion)
                    return canceled;
                return TDev.Promise.join({
                    installedHeaders: installedHeaders,
                    indexTable: getIndexTablePromise(),
                    scriptsTable: getScriptsTablePromise()
                });
            }, function (e) {
                if (e.status == 204 || false) {
                    mySyncVersion = new Object();
                    return canceled;
                }
                throw e;
            }).then(function (data) {
                time("opendb+user/installed");
                if (syncVersion != mySyncVersion)
                    return canceled;
                var user = data.installedHeaders.user;
                if (user) {
                    currentUserInfo = user;
                    if (currentUserPromise) {
                        currentUserPromise.success(user);
                        currentUserPromise = null;
                    }
                }
                var min = data.installedHeaders.minimum;
                lastV = data.installedHeaders.v;
                if (min && TDev.Cloud.currentReleaseId && min < TDev.Cloud.currentReleaseId) {
                    if (World.waitForUpdate(min)) {
                        syncVersion = new Object();
                        return;
                    }
                }
                if (World.onNewNotificationChanged)
                    World.onNewNotificationChanged(data.installedHeaders.newNotifications);
                if (TDev.Runtime.offerNotifications()) {
                    var notifications = data.installedHeaders.notifications;
                    if (TDev.Runtime.refreshNotifications)
                        TDev.Runtime.refreshNotifications(notifications);
                    World._askToEnableNotifications = !notifications;
                }
                World._askEmail = !data.installedHeaders.email;
                World._askToEnableEmailNewsletter = !data.installedHeaders.emailNewsletter;
                World._askToEnableEmailNotifications = !data.installedHeaders.emailNotifications;
                World._profileIndex = data.installedHeaders.profileIndex || 0;
                World._profileCount = data.installedHeaders.profileCount || 0;
                if (data.installedHeaders.blobcontainer)
                    TDev.Cloud.config.workspaceUrl = data.installedHeaders.blobcontainer;
                TDev.Random.addCloudEntropy(data.installedHeaders.random);
                if (!TDev.Cloud.lite && data.installedHeaders.time) {
                    var now = new Date().getTime();
                    var seconds = (now - data.installedHeaders.time * 1000) / 1000;
                    if (Math.abs(seconds) > 180) {
                        TDev.HTML.showProgressNotification(v ? undefined : "syncing canceled.");
                        syncVersion = undefined;
                        if (onBadTime)
                            onBadTime(seconds);
                        return;
                    }
                }
                if (data.installedHeaders.askBeta && World.switchToChannel)
                    askBeta = true;
                askSomething = data.installedHeaders.askSomething;
                updateCache = {};
                data.installedHeaders.headers.forEach(function (hd) {
                    if (hd.updateId && hd.scriptId != hd.updateId && hd.updateTime > hd.scriptTime)
                        updateCache[hd.scriptId] = hd.updateId;
                });
                localStorage["updateCacheForInstalled"] = JSON.stringify(updateCache);
                data.keys = data.indexTable.getKeysAsync();
                return TDev.Promise.join(data);
            }).then(function (data) {
                time("readdb1");
                if (syncVersion != mySyncVersion)
                    return canceled;
                data.items = data.indexTable.getItemsAsync(data.keys);
                if (!TDev.Cloud.lite)
                    data.scriptVersionsInCloudItems = data.scriptsTable.getItemsAsync(data.keys.map(function (guid) { return guid + "-scriptVersionInCloud"; }));
                return TDev.Promise.join(data);
            }).then(function (data) {
                time("readdb2");
                if (syncVersion != mySyncVersion)
                    return canceled;
                var recentUses = [];
                var newerOrDeletedGuids = {};
                data.installedHeaders.headers.forEach(function (header) {
                    var existingItem = data.items[header.guid];
                    var isNewer = true;
                    if (existingItem) {
                        var existingHeader = JSON.parse(existingItem);
                        if (TDev.Cloud.lite) {
                            isNewer = header.scriptVersion.baseSnapshot != existingHeader.scriptVersion.baseSnapshot && header.scriptVersion.baseSnapshot != existingHeader.pendingMerge;
                            if (existingHeader.status == "deleted")
                                isNewer = false;
                            if (!isNewer && existingHeader.scriptVersion.instanceId == "cloud" && header.status == "published" && existingHeader.status == "unpublished")
                                isNewer = true;
                        }
                        else
                            isNewer = TDev.Cloud.isVersionNewer(header.scriptVersion, existingHeader.scriptVersion);
                        if (header.recentUse < existingHeader.recentUse)
                            recentUses.push(existingHeader);
                    }
                    if (isNewer) {
                        newerOrDeletedGuids[header.guid] = true;
                        if (header.status === "deleted") {
                            if (existingItem)
                                deletedHeaders.push(header);
                        }
                        else {
                            newerHeaders.push(header);
                        }
                    }
                    else {
                        var cloudScriptVersion = JSON.stringify(header.scriptVersion);
                        var uptodate = TDev.Promise.as();
                        if (!TDev.Cloud.lite && data.scriptVersionsInCloudItems[header.guid + "-scriptVersionInCloud"] !== cloudScriptVersion)
                            uptodate = uptodate.then(function () { return setCloudScriptVersionAsync(data.scriptsTable, header.guid, cloudScriptVersion); });
                        if (header.recentUse > existingHeader.recentUse)
                            uptodate = uptodate.then(function () { return recentUseAsync(data.indexTable, header.guid, header.recentUse); });
                        uptodates.push(uptodate);
                    }
                });
                data.keys.forEach(function (key) {
                    var header = JSON.parse(data.items[key]);
                    if (newerOrDeletedGuids[header.guid])
                        return;
                    if (header.status === "tobepublished")
                        tobepublished.push(header);
                    var isDirty = true;
                    if (TDev.Cloud.lite) {
                        isDirty = header.scriptVersion.instanceId != "cloud";
                    }
                    else {
                        var s = data.scriptVersionsInCloudItems[key + "-scriptVersionInCloud"];
                        if (s) {
                            var cloudScriptVersion = JSON.parse(s);
                            if (!TDev.Cloud.isVersionNewer(header.scriptVersion, cloudScriptVersion))
                                isDirty = false;
                        }
                    }
                    if (isDirty)
                        dirtyHeaders.push(header);
                });
                log(recentUses.length + " items with newer recentUses");
                log(newerHeaders.length + " newer items to download, " + deletedHeaders.length + " deleted items");
                log(dirtyHeaders.length + " items to upload");
                progress(newerHeaders.length, dirtyHeaders.length, tobepublished.length);
                if (recentUses.length > 0 && uploadRecentUses)
                    data.recentUses = recentUsesInstalledAsync(recentUses);
                return TDev.Promise.join(data);
            }).then(function (data) {
                time("diff");
                pendingMetaItems = [];
                data.downloaded = TDev.Promise.thenEach(newerHeaders, function (h) {
                    if (syncVersion != mySyncVersion)
                        return canceled;
                    return downloadInstalledAsync(data.indexTable, data.scriptsTable, h).then(function () {
                        progress(-1, 0, 0);
                    });
                });
                data.removed = TDev.Promise.thenEach(deletedHeaders, function (h) {
                    if (syncVersion != mySyncVersion)
                        return canceled;
                    return removeInstalledAsync(data.indexTable, data.scriptsTable, h.guid);
                });
                data.uploaded = TDev.Promise.thenEach(dirtyHeaders, function (h) {
                    if (syncVersion != mySyncVersion)
                        return canceled;
                    return uploadInstalledAsync(data.indexTable, data.scriptsTable, h).then(function () {
                        progress(0, -1, 0);
                    });
                });
                data.uptodates = TDev.Promise.join(uptodates);
                return TDev.Promise.join(data);
            }).then(function (data) {
                time("download+upload");
                if (syncVersion != mySyncVersion)
                    return canceled;
                data.tobepublished = TDev.Promise.thenEach(tobepublished, function (header) { return publishInstalledAsync(data.indexTable, data.scriptsTable, header).then(function (result) {
                    progress(0, 0, -1);
                    if (!result)
                        TDev.ModalDialog.info(TDev.lf("publishing failed"), TDev.lf("There was a versioning mismatch between your local state and the cloud. Please check the content of the script you want to publish and then try again."));
                }); });
                data.progress = TDev.Cloud.postPendingProgressAsync();
                if (TDev.Cloud.lite && pendingMetaItems.length > 0) {
                    data.postmeta = TDev.Cloud.postUserInstalledAsync({ metas: pendingMetaItems });
                }
                return TDev.Promise.join(data);
            }).then(function () {
                time("publish");
                if (!v)
                    TDev.RT.Perf.stop(totalCounter);
                if (syncVersion != mySyncVersion)
                    return;
                syncVersion = undefined;
                TDev.HTML.showProgressNotification(v ? undefined : TDev.lf("syncing done"), true, 0, 1000);
                if (askBeta && onAskBeta && !/localhost/.test(window.location.href))
                    onAskBeta();
                else if (askSomething && onAskSomething)
                    onAskSomething(askSomething);
                else if (onNoOtherAsk)
                    onNoOtherAsk();
                return undefined;
            }, function (e) {
                if (syncVersion != mySyncVersion)
                    return;
                syncVersion = undefined;
                var status = e.status;
                var errorMessage = e.errorMessage;
                if (!status)
                    Object.keys(e).forEach(function (k) {
                        var f = e[k];
                        if (!f)
                            return;
                        if (f.status)
                            status = f.status;
                        if (f.errorMessage)
                            errorMessage = f.errorMessage;
                        if (typeof f == "object")
                            Object.keys(f).forEach(function (l) {
                                var g = f[l];
                                if (!g)
                                    return;
                                if (g.status)
                                    status = g.status;
                                if (g.errorMessage)
                                    errorMessage = g.errorMessage;
                            });
                    });
                var info = "";
                if (status || errorMessage)
                    info = " (code " + status + (errorMessage ? (": " + errorMessage) : "") + ")";
                TDev.Util.log('nosync: ' + info);
                if (TDev.Util.navigatingAway) {
                    TDev.HTML.showProgressNotification(undefined);
                    return undefined;
                }
                else if (status == 442 && TDev.Cloud._migrate) {
                    TDev.Cloud._migrate();
                    return undefined;
                }
                else if (status == 400) {
                    var message = TDev.lf("Cloud precondition violated") + info;
                    TDev.HTML.showProgressNotification(message);
                    return message;
                }
                else if (status == 503) {
                    var message = TDev.lf("Did you post a lot recently? You must wait for one hour before you can post more.") + info;
                    TDev.HTML.showProgressNotification(message);
                    return message;
                }
                else if (status == 403) {
                    var message = status == 403 ? TDev.Cloud.hasAccessToken() ? onNotLoggedIn ? TDev.lf("cannot sync - your access token has expired and will renew automatically") + info : TDev.lf("cannot sync - your access token has expired") + info : TDev.lf("cannot sync - you are not signed in") + info : TDev.lf("cannot sync") + info;
                    TDev.HTML.showProgressNotification(message);
                    if (status == 403) {
                        if (!onNotLoggedIn)
                            TDev.Cloud.handlePostingError(e, TDev.lf("sync"));
                        else
                            TDev.Cloud.accessTokenExpired();
                    }
                    if (onNotLoggedIn)
                        onNotLoggedIn();
                    World.cancelContinuouslySync();
                    return message;
                }
                else if (!TDev.Cloud.isTouchDevelopOnline()) {
                    var message = TDev.lf("cannot sync - you are in offline mode");
                    TDev.HTML.showProgressNotification(v ? undefined : message);
                    return message;
                }
                else {
                    var message = TDev.lf("cannot sync - are you offline?") + info;
                    TDev.HTML.showProgressNotification(v ? undefined : message);
                    return message;
                }
            });
        }
        World.syncAsync = syncAsync;
        function saveAsync(guid, onNotLoggedIn, onBadTime) {
            if (onNotLoggedIn === void 0) { onNotLoggedIn = undefined; }
            if (onBadTime === void 0) { onBadTime = undefined; }
            if (!TDev.Cloud.getUserId() || TDev.Cloud.isOffline()) {
                TDev.Util.log('save skipped: not auth or offline');
                return TDev.Promise.as();
            }
            var mySyncVersion = new Object();
            syncVersion = mySyncVersion;
            var canceled = TDev.Promise.wrapError("canceled");
            log("starting save");
            return TDev.Promise.join({
                indexTable: getIndexTablePromise(),
                scriptsTable: getScriptsTablePromise(),
                header: getInstalledHeaderAsync(guid)
            }).then(function (data) {
                if (syncVersion != mySyncVersion)
                    return;
                return uploadInstalledAsync(data.indexTable, data.scriptsTable, data.header);
            }).then(function (result) {
                if (syncVersion != mySyncVersion)
                    return;
                syncVersion = undefined;
                TDev.HTML.showSaveNotification(result.numErrors ? TDev.lf("problems saving!") : TDev.lf("saved"));
                return result;
            }, function (e) {
                if (syncVersion != mySyncVersion)
                    return;
                syncVersion = undefined;
                var status = e.status;
                var errorMessage = e.errorMessage;
                var info = "";
                if (status || errorMessage)
                    info = " (code " + status + (errorMessage ? (": " + errorMessage) : "") + ")";
                if (status == 400)
                    throw new Error("Cloud precondition violated" + info);
                else if (status == 403 || (!TDev.Cloud.lite && TDev.Cloud.isOnline() && /localhost/.test(document.URL))) {
                    TDev.HTML.showSaveNotification(TDev.lf("could not save - you are not signed in ({0:500})", status));
                    if (status == 403)
                        TDev.Cloud.accessTokenExpired();
                    if (onNotLoggedIn)
                        onNotLoggedIn();
                }
                else
                    TDev.HTML.showSaveNotification(TDev.lf("cannot back up to cloud - you appear to be offline"));
            });
        }
        World.saveAsync = saveAsync;
        function uninstall(header) {
            header.scriptVersion = { instanceId: TDev.Cloud.getWorldId(), version: 2147483647, time: 253402300799, baseSnapshot: header.scriptVersion.baseSnapshot };
            header.status = "deleted";
            return header;
        }
        function uninstallAsync(guid) {
            if (!TDev.Util.check(!!guid))
                return TDev.Promise.as(undefined);
            log("starting uninstall of " + guid);
            return TDev.Promise.join({
                indexTable: getIndexTablePromise(),
                scriptsTable: getScriptsTablePromise(),
            }).then(function (data) {
                data.items = data.indexTable.getItemsAsync([guid]);
                return TDev.Promise.join(data);
            }).then(function (data) {
                var h = data.items[guid];
                if (!h)
                    return undefined;
                var header = JSON.parse(h);
                return setUnInstalledAsync(data.indexTable, data.scriptsTable, header);
            });
        }
        World.uninstallAsync = uninstallAsync;
        function publishAsync(guid, hidden) {
            if (!TDev.Util.check(!!guid))
                return TDev.Promise.as(undefined);
            log("starting publishing of " + guid);
            return TDev.Promise.join({
                indexTable: getIndexTablePromise()
            }).then(function (data) {
                data.items = data.indexTable.getItemsAsync([guid]);
                return TDev.Promise.join(data);
            }).then(function (data) {
                var h = data.items[guid];
                if (!h)
                    return undefined;
                var header = JSON.parse(h);
                if (header.status !== "unpublished")
                    return undefined;
                header.status = "tobepublished";
                header.publishAsHidden = hidden;
                var headerItem = {};
                headerItem[header.guid] = JSON.stringify(header);
                return data.indexTable.setItemsAsync(headerItem);
            });
        }
        World.publishAsync = publishAsync;
        function recentUseAsync(indexTable, guid, recentUse) {
            if (!TDev.Util.check(!!guid))
                return TDev.Promise.as(undefined);
            return TDev.Promise.join({
                items: indexTable.getItemsAsync([guid])
            }).then(function (data) {
                var h = data.items[guid];
                if (!h)
                    return undefined;
                var header = JSON.parse(h);
                if (header.recentUse < recentUse)
                    header.recentUse = recentUse;
                var headerItem = {};
                headerItem[header.guid] = JSON.stringify(header);
                return indexTable.setItemsAsync(headerItem);
            });
        }
        World.recentUseAsync = recentUseAsync;
        function getCurrentTime() {
            return Math.floor(new Date().getTime() / 1000);
        }
        World.getCurrentTime = getCurrentTime;
        function stripHeaderForSave(hd) {
            return {
                cloudId: TDev.Cloud.config.cloudId,
                scriptId: hd.scriptId,
                userId: TDev.Cloud.isRestricted() ? undefined : hd.userId,
                status: hd.status,
                lastUse: hd.scriptVersion ? hd.scriptVersion.time : getCurrentTime(),
                editor: hd.editor || "touchdevelop",
                name: hd.meta.name,
                comment: hd.meta.comment,
            };
        }
        World.stripHeaderForSave = stripHeaderForSave;
        function installFromSaveAsync(hd, scriptText) {
            var tm = hd.lastUse || hd.recentUse || getCurrentTime();
            tm = TDev.Util.intBetween(1350000000, tm, getCurrentTime());
            if (!hd.meta)
                hd.meta = {};
            var name = hd.name || hd.meta.name || "no name";
            var comment = hd.comment || hd.meta.comment || "";
            var h = {
                status: hd.status === "published" ? "published" : "unpublished",
                scriptId: hd.scriptId || "",
                userId: hd.userId || (hd.scriptId ? "bogususerid" : ""),
                name: name,
                meta: {
                    name: name,
                    comment: comment,
                },
                scriptVersion: {
                    instanceId: TDev.Cloud.getWorldId(),
                    version: 0,
                    time: tm,
                    baseSnapshot: ""
                },
                guid: TDev.Util.guidGen(),
                editor: hd.editor == "touchdevelop" ? "" : hd.editor,
                recentUse: getCurrentTime(),
            };
            if (!/^\w{1,50}$/.test(h.editor))
                h.editor = "";
            if (!/^[a-z]{1,20}$/.test(h.scriptId)) {
                h.scriptId = "";
                h.userId = "";
            }
            if (h.userId && !/^[a-z]{1,20}$/.test(h.userId))
                h.userId = "bogususerid";
            if (!h.editor)
                h.meta = null;
            return TDev.Promise.join({
                indexTable: getIndexTablePromise(),
                scriptsTable: getScriptsTablePromise(),
            }).then(function (data) {
                return setInstalledAsync(data.indexTable, data.scriptsTable, h, scriptText, null, null, null).then(function () { return h; });
            });
        }
        World.installFromSaveAsync = installFromSaveAsync;
        function installAsync(status, scriptId, userId, stub) {
            var meta;
            if (stub.editorName == "touchdevelop") {
                meta = World.getScriptMeta(stub.scriptText);
                TDev.Util.assert(meta.name.trim() == stub.scriptName.trim());
                stub.editorName = "";
            }
            else {
                meta = {
                    localGuid: TDev.Util.guidGen(),
                    name: stub.scriptName,
                    comment: stub.scriptComment,
                };
            }
            var h = {
                status: status,
                scriptId: scriptId,
                userId: userId,
                meta: meta,
                name: meta.name,
                scriptVersion: { instanceId: TDev.Cloud.getWorldId(), version: 0, time: getCurrentTime(), baseSnapshot: "" },
                guid: meta.localGuid,
                editor: stub.editorName,
            };
            TDev.Util.assert(!!h.guid);
            return TDev.Promise.join({
                indexTable: getIndexTablePromise(),
                scriptsTable: getScriptsTablePromise(),
            }).then(function (data) {
                return setInstalledAsync(data.indexTable, data.scriptsTable, h, stub.scriptText, null, null, null).then(function () { return h; });
            });
        }
        function installPublishedAsync(scriptId, userId) {
            if (!TDev.Util.check(!!scriptId))
                return TDev.Promise.as(undefined);
            return getInstalledAsync().then(function (items) {
                var guids = Object.keys(items);
                var matchingGuids = guids.filter(function (guid) {
                    var item = items[guid];
                    return item.status == "published" && item.scriptId == scriptId;
                });
                if (matchingGuids.length > 0)
                    return items[matchingGuids[0]];
                return TDev.Promise.join({
                    text: TDev.ScriptCache.getScriptAsync(scriptId),
                    json: TDev.Browser.TheApiCacheMgr.getAsync(scriptId, true),
                }).then(function (data) {
                    var text = data.text;
                    var json = data.json;
                    if (!text) {
                        TDev.HTML.showErrorNotification("cannot get script /" + scriptId);
                        return new TDev.PromiseInv();
                    }
                    else {
                        return installAsync("published", scriptId, userId, {
                            scriptText: text,
                            editorName: json.editor || "touchdevelop",
                            scriptName: json.name,
                            scriptComment: json.description,
                        });
                    }
                });
            });
        }
        World.installPublishedAsync = installPublishedAsync;
        function installUnpublishedAsync(baseScriptId, baseUserId, stub) {
            return installAsync("unpublished", baseScriptId, baseUserId, stub);
        }
        World.installUnpublishedAsync = installUnpublishedAsync;
        function getInstalledAsync() {
            return TDev.Promise.join({
                indexTable: getIndexTablePromise(),
                scriptsTable: getScriptsTablePromise(),
            }).then(function (data) {
                data.keys = data.indexTable.getKeysAsync();
                return TDev.Promise.join(data);
            }).then(function (data) {
                return data.indexTable.getItemsAsync(data.keys).then(function (items) { return TDev.Promise.thenEach(items, function (v) { return JSON.parse(v); }); });
            });
        }
        World.getInstalledAsync = getInstalledAsync;
        function getInstalledHeaderAsync(guid) {
            if (!TDev.Util.check(!!guid))
                return TDev.Promise.as(undefined);
            return getIndexTablePromise().then(function (indexTable) { return indexTable.getValueAsync(guid); }).then(function (s) { return s ? JSON.parse(s) : undefined; });
        }
        World.getInstalledHeaderAsync = getInstalledHeaderAsync;
        function getInstalledScriptAsync(guid) {
            if (!TDev.Util.check(!!guid))
                return TDev.Promise.as(undefined);
            return getScriptsTablePromise().then(function (scriptsTable) { return scriptsTable.getValueAsync(guid + "-script"); });
        }
        World.getInstalledScriptAsync = getInstalledScriptAsync;
        function getInstalledEditorStateAsync(guid) {
            if (!TDev.Util.check(!!guid))
                return TDev.Promise.as(undefined);
            return getScriptsTablePromise().then(function (scriptsTable) { return scriptsTable.getValueAsync(guid + "-editorState"); });
        }
        World.getInstalledEditorStateAsync = getInstalledEditorStateAsync;
        function getInstalledScriptVersionInCloud(guid) {
            if (!TDev.Util.check(!!guid))
                return TDev.Promise.as(undefined);
            return getScriptsTablePromise().then(function (scriptsTable) { return scriptsTable.getValueAsync(guid + "-scriptVersionInCloud"); });
        }
        World.getInstalledScriptVersionInCloud = getInstalledScriptVersionInCloud;
        function getAnyScriptAsync(guid) {
            if (/-/.test(guid))
                return getInstalledScriptAsync(guid);
            else
                return TDev.ScriptCache.getScriptAsync(guid);
        }
        World.getAnyScriptAsync = getAnyScriptAsync;
        function getInstalledScriptsAsync(guids) {
            return getScriptsTablePromise().then(function (scriptsTable) { return scriptsTable.getItemsAsync(guids.map(function (g) { return g + "-script"; })).then(function (map) {
                var r = {};
                guids.forEach(function (g) {
                    r[g] = map[g + "-script"];
                });
                return r;
            }); });
        }
        World.getInstalledScriptsAsync = getInstalledScriptsAsync;
        function getScriptRestoreAsync(guid) {
            var d = null;
            return TDev.Promise.join({
                indexTable: getIndexTablePromise(),
                scriptsTable: getScriptsTablePromise(),
            }).then(function (data) {
                d = data;
                return TDev.Promise.join([
                    data.indexTable.getValueAsync(guid),
                    data.scriptsTable.getItemsAsync([
                        guid + "-scriptVersionInCloud",
                        guid + "-editorState",
                        guid + "-script"
                    ])
                ]);
            }).then(function (resp) {
                var hd = {};
                hd[guid] = resp[0];
                var entries = resp[1];
                return function () { return TDev.Promise.join([d.indexTable.setItemsAsync(hd), d.scriptsTable.setItemsAsync(entries)]); };
            });
        }
        World.getScriptRestoreAsync = getScriptRestoreAsync;
        function setInstalledScriptAsync(header, script, editorState, scriptState, scriptVersionInCloud) {
            if (scriptState === void 0) { scriptState = null; }
            if (scriptVersionInCloud === void 0) { scriptVersionInCloud = null; }
            if (!TDev.Util.check(!!header))
                return TDev.Promise.as(undefined);
            log("setting " + header.guid);
            return TDev.Promise.join({
                indexTable: getIndexTablePromise(),
                scriptsTable: getScriptsTablePromise(),
            }).then(function (data) {
                return setInstalledAsync(data.indexTable, data.scriptsTable, header, script, editorState, scriptState, scriptVersionInCloud);
            });
        }
        World.setInstalledScriptAsync = setInstalledScriptAsync;
        function initUpdateCache() {
            if (!updateCache) {
                var s = localStorage["updateCacheForInstalled"];
                updateCache = s ? JSON.parse(s) : {};
            }
        }
        function rememberUpdate(id, update) {
            addUpdates[id] = update;
        }
        World.rememberUpdate = rememberUpdate;
        function updateFor(h) {
            initUpdateCache();
            if (h && h.status == "published")
                return updateCache[h.scriptId] || addUpdates[h.scriptId] || null;
            return null;
        }
        World.updateFor = updateFor;
        function updateAsync(guid) {
            var id = "";
            return getInstalledHeaderAsync(guid).then(function (h) {
                id = updateFor(h);
                if (!id)
                    return TDev.Promise.as();
                return TDev.ScriptCache.getScriptAsync(id);
            }).then(function (text) {
                if (!text)
                    return TDev.Promise.as();
                return getInstalledHeaderAsync(guid).then(function (h) {
                    if (h.status != "published")
                        return TDev.Promise.as();
                    h.status = "published";
                    h.scriptId = id;
                    h.meta = null;
                    return updateInstalledScriptAsync(h, text, null, true);
                });
            });
        }
        World.updateAsync = updateAsync;
        function updateInstalledScriptAsync(hd, script, state, background, scriptVersionInCloud) {
            if (background === void 0) { background = false; }
            if (scriptVersionInCloud === void 0) { scriptVersionInCloud = ""; }
            if (!background) {
                hd.status = "unpublished";
                hd.recentUse = getCurrentTime();
            }
            hd.scriptVersion.instanceId = TDev.Cloud.getWorldId();
            hd.scriptVersion.time = getCurrentTime();
            hd.scriptVersion.version++;
            if (!hd.editor)
                hd.meta = null;
            return World.setInstalledScriptAsync(hd, script, state, "", scriptVersionInCloud);
        }
        World.updateInstalledScriptAsync = updateInstalledScriptAsync;
        World.switchToChannel = function (ch) {
            if (ch == "beta")
                TDev.Util.navigateInWindow(TDev.Cloud.getServiceUrl() + "/app/beta?nocache=" + TDev.Util.guidGen());
            else
                TDev.Util.navigateInWindow(TDev.Cloud.getServiceUrl() + "/app/");
        };
    })(World = TDev.World || (TDev.World = {}));
})(TDev || (TDev = {}));
var TDev;
(function (TDev) {
    TDev.onWallClose = null;
    var RuntimeHostBase = (function () {
        function RuntimeHostBase() {
            this.wallContainer = TDev.div('');
            this.backBtnDiv = TDev.div(null);
            this.scriptTitleDiv = TDev.div("scriptTitle");
            this.titleDiv = TDev.div("title");
            this.subtitleDiv = TDev.div("subtitle");
            this.titleContainer = TDev.div("wallTitleDiv");
            this.cloudSymbol = TDev.div("wallCloudSymbol");
            this.cloudStatus = TDev.div("wallCloudStatus");
            this.bgPictureContainer = TDev.div("wallBgPictureHorizontal");
            this.fullScreenContainer = TDev.div("wallFullScreenContainer");
            this.adContainer = TDev.div('wallAdContainer');
            this.wallWidth = 1000;
            this.wallHeight = 1000;
            this.wallOrientation = 0;
            this.wallVisible = false;
            this.copyrightHeight = 26;
            this.keyState = null;
            this.localProxyAsync = undefined;
            this.keyboard = undefined;
            this.cssSetup = false;
            this.cs_hasCloudState = false;
            this.cs_status = "";
            this.cs_type = "";
            this.cs_color = "#000000";
        }
        RuntimeHostBase.prototype.getWall = function () {
            return TDev.elt("theWall");
        };
        RuntimeHostBase.prototype.isHeadless = function () {
            return TDev.Browser.isHeadless || (this.currentRt && this.currentRt.headlessPluginMode);
        };
        RuntimeHostBase.prototype.fullWallHeight = function () {
            this.computeCopyrightHeight();
            return TDev.SizeMgr.windowHeight - this.copyrightHeight;
        };
        RuntimeHostBase.prototype.computeCopyrightHeight = function () {
            this.copyrightHeight = Math.round(TDev.SizeMgr.topFontSize * 0.7 * 1.66);
        };
        RuntimeHostBase.prototype.userWallHeight = function () {
            if (!this.currentRt.getCurrentPage().chromeVisible)
                return this.fullWallHeight();
            this.computeCopyrightHeight();
            return TDev.SizeMgr.windowHeight - 4 * TDev.SizeMgr.topFontSize - this.copyrightHeight;
        };
        RuntimeHostBase.prototype.fullWallWidth = function () {
            return TDev.SizeMgr.wallWindowWidth;
        };
        RuntimeHostBase.prototype.init = function (rt) {
            this.currentRt = rt;
        };
        RuntimeHostBase.prototype.liveMode = function () {
            return false;
        };
        RuntimeHostBase.prototype.dontWaitForEvents = function () {
            return false;
        };
        RuntimeHostBase.prototype.astOfAsync = function (id) {
            return TDev.Promise.as(undefined);
        };
        RuntimeHostBase.prototype.deploymentSettingsAsync = function (id) {
            return TDev.Promise.as(undefined);
        };
        RuntimeHostBase.prototype.pickScriptAsync = function (mode, message) {
            return TDev.Promise.as(undefined);
        };
        RuntimeHostBase.prototype.saveAstAsync = function (id, ast) {
            return TDev.Promise.as(undefined);
        };
        RuntimeHostBase.prototype.packageScriptAsync = function (id, options) {
            return TDev.Promise.as(undefined);
        };
        RuntimeHostBase.prototype.showBackButton = function () {
            if (TDev.Browser.notifyBackToHost)
                return this.currentRt.getCurrentPage().backButtonVisible;
            if (this.currentRt.getPageCount() == 1 && (TDev.Browser.isCompiledApp || TDev.SizeMgr.splitScreen))
                return false;
            if (!this.currentRt.isStopped())
                return this.currentRt.getCurrentPage().backButtonVisible;
            return true;
        };
        RuntimeHostBase.prototype.applyPageAttributes = function (wp) {
            this.titleDiv.setChildren(wp.title);
            this.subtitleDiv.setChildren(wp.subtitle);
            if (this.showBackButton())
                this.titleContainer.className = 'wallTitleDiv';
            else
                this.titleContainer.className = 'wallTitleDiv wallTitleDivFirst';
            var wall = TDev.elt("wallOverlay");
            wall.style.background = wp.bgColor;
            wall.style.color = wp.fgColor;
            this.updateCloudStateColor(wp.fgColor);
            var bgPic = this.bgPictureContainer;
            if (wp.bgVideo) {
                wp.bgVideo.style.width = '100%';
                wp.bgVideo.style.height = '100%';
                wp.bgVideo.style.overflow = 'hidden';
                wp.bgVideo.controls = false;
                bgPic.className = "wallBgPictureHorizontal";
                bgPic.setChildren(wp.bgVideo);
                wp.bgVideo.play();
            }
            else if (wp.bgPicture && wp.bgPictureWidth > 0 && wp.bgPictureHeight > 0) {
                var ww = wp.bgPictureWidth;
                var hh = wp.bgPictureHeight;
                var pic = wp.bgPicture;
                bgPic.setChildren(pic);
                var r = hh / ww;
                var sr = window.innerHeight / window.innerWidth;
                if (ww / hh < TDev.SizeMgr.wallWindowWidth / TDev.SizeMgr.windowHeight) {
                    pic.style.width = '100%';
                    var h = (100 * r / sr);
                    pic.style.height = h + '%';
                    bgPic.style.left = "0";
                    bgPic.style.top = (100 - h) / 2 + "%";
                    bgPic.className = "wallBgPictureHorizontal";
                }
                else {
                    var w = 100 / r * sr;
                    pic.style.width = w + '%';
                    pic.style.height = '100%';
                    bgPic.style.left = (100 - w) / 2 + "%";
                    bgPic.style.top = "0";
                    bgPic.className = "wallBgPictureVertical";
                }
            }
            else if (wp.bgPictureUrl) {
                bgPic.style.backgroundImage = TDev.HTML.cssImage(wp.bgPictureUrl);
                bgPic.style.backgroundSize = "cover";
                bgPic.style.width = '100%';
                bgPic.style.height = '100%';
                bgPic.className = 'wallBgPictureVertical';
            }
            else {
                bgPic.className = "";
                bgPic.style.width = '';
                bgPic.style.height = '';
                bgPic.style.backgroundImage = '';
                bgPic.style.backgroundSize = '';
                bgPic.setChildren([]);
            }
            var walkHtml = function (e) {
                if (!e)
                    return;
                if (e.getAttribute && e.getAttribute("fill")) {
                    e.setAttribute("fill", wp.fgColor);
                }
                if (e.className == "topMenu-button-frame")
                    e.style.borderColor = wp.fgColor;
                else if (e.className == "topMenu-button-desc" || e.className == "appBarSymbol")
                    e.style.color = wp.fgColor;
                TDev.Util.childNodes(e).forEach(walkHtml);
            };
            walkHtml(TDev.elt("wallBtns"));
            walkHtml(TDev.elt("wallFullScreenBtns"));
            walkHtml(TDev.elt("wallBottomBtns"));
        };
        RuntimeHostBase.prototype.setTransform3d = function (trans, origin, perspective) {
            var ch = this.fullScreenContainer.firstChild;
            if (ch)
                TDev.Util.setTransform(ch, trans, origin, perspective);
        };
        RuntimeHostBase.prototype.fullScreenElement = function () {
            if (this.isFullScreen())
                return this.fullScreenContainer.firstElementChild;
            return undefined;
        };
        RuntimeHostBase.prototype.setFullScreenElement = function (element) {
            this.fullScreenContainer.setChildren(element);
            if (element) {
                var wall = TDev.elt("wallOverlay");
                this.fullScreenContainer.style.position = "relative";
                this.fullScreenContainer.style.display = "block";
            }
            else {
                this.fullScreenContainer.style.display = "none";
                this.fullScreenContainer.innerHTML = "";
            }
            this.updateButtonsVisibility();
        };
        RuntimeHostBase.prototype.isFullScreen = function () {
            return this.fullScreenContainer.style.display != "none" && !!this.fullScreenContainer.firstChild;
        };
        RuntimeHostBase.prototype.copyrightElement = function () {
            var _this = this;
            if (TDev.Browser.isCompiledApp && !TDev.Browser.webRunner)
                return TDev.div(null);
            if (TDev.Browser.inEditor)
                return TDev.div(null);
            var copyrights = TDev.div("copyright-text copyright-info");
            var logo = TDev.div("copyright-text copyright-logo", TDev.SVG.getHorizLogo());
            var theNote = TDev.div("copyright-note", logo, copyrights);
            var aw = window;
            var userName = TDev.Util.htmlEscape(aw.userName);
            var userId = TDev.Util.htmlEscape(aw.userId);
            var appName = TDev.Util.htmlEscape(aw.webAppName);
            var betaFriendlyId = aw.betaFriendlyId;
            var shareLink = function () { return TDev.Browser.webRunner ? window.location.toString().replace(/#.*/, "") : _this.currentRt && _this.currentRt.currentScriptId ? TDev.Cloud.getServiceUrl() + "/" + _this.currentRt.currentScriptId : ""; };
            var author = TDev.Browser.inEditor ? "" : " by <b>" + userName + "</b>";
            var betaNote = betaFriendlyId ? ("<b>" + betaFriendlyId + "</b> ") : "";
            betaNote += "<b>" + appName + "</b>" + author;
            TDev.Browser.setInnerHTML(copyrights, "©&nbsp;&nbsp;" + "<span class='beta-underline'>privacy and cookies</span>&nbsp;&nbsp;" + "<span class='beta-underline'>legal</span>");
            var link = function (text, lnk) { return TDev.HTML.mkButton(text, function () {
                window.open(/:\/\//.test(lnk) ? lnk : TDev.Cloud.getServiceUrl() + lnk);
            }); };
            var popup = function () {
                var m = new TDev.ModalDialog();
                m.fullWhite();
                m.add(TDev.div("wall-dialog-header", TDev.Util.htmlUnescape(appName)));
                m.addHTML(TDev.lf("This web app was created {0} using Touch Develop.", author));
                m.addHTML(TDev.lf("The Touch Develop platform - Copyright © {0} Microsoft Corporation. All rights reserved.", new Date().getFullYear()));
                m.addHTML(TDev.lf("<b>DISCLAIMER:</b> This web app is not endorsed by Microsoft."));
                if (!TDev.Browser.inEditor)
                    m.add(TDev.div("wall-dialog-buttons", link("more by " + userName, "/" + userId), link("try touch develop", "")));
                m.add(TDev.div("wall-dialog-buttons", TDev.Cloud.config.legalButtons.map(function (b) { return link(b.name, b.url); })));
                m.show();
            };
            logo.withClick(popup);
            copyrights.withClick(popup);
            return theNote;
        };
        RuntimeHostBase.prototype.askSourceAccessAsync = function (source, description, secondchance, critical) {
            if (!TDev.RuntimeSettings.askSourceAccess)
                return TDev.Promise.as(true);
            var rt = this.currentRt;
            return rt.permissionsAsync().then(function (d) {
                var v = d[source];
                if (v === false && secondchance)
                    v = undefined;
                if (v != undefined) {
                    if (!v)
                        TDev.HTML.showProgressNotification("denied access to " + description);
                    return TDev.Promise.as(!!v);
                }
                return new TDev.Promise(function (onSuccess, onError, onProgress) {
                    var m = new TDev.ModalDialog();
                    var allow = false;
                    m.onDismiss = function () {
                        d[source] = allow;
                        rt.savePermissionsAsync(d).done(function () { return onSuccess(allow); });
                    };
                    var buttons;
                    m.add([
                        TDev.div("wall-dialog-header", TDev.lf("allow access to {0}?", source)),
                        TDev.div("wall-dialog-body", TDev.lf("This script wants to access {0}", description)),
                        buttons = TDev.div("wall-dialog-buttons", TDev.HTML.mkButton(TDev.lf("deny"), function () {
                            allow = false;
                            m.dismiss();
                        }), TDev.HTML.mkButton(TDev.lf("allow"), function () {
                            allow = true;
                            m.dismiss();
                        }))
                    ]);
                    if (critical) {
                        m.critical();
                        buttons.style.display = "none";
                        TDev.Util.setTimeout(5000, function () {
                            buttons.style.display = "block";
                        });
                    }
                    m.show();
                });
            });
        };
        RuntimeHostBase.prototype.updateButtonsVisibility = function () {
            if (this.isHeadless())
                return;
            var wp = this.currentRt.getCurrentPage();
            var element = this.fullScreenContainer.firstChild;
            var isStopped = this.currentRt.isStopped();
            this.titleContainer.style.display = (!wp.chromeVisible || element || TDev.SizeMgr.splitScreen) ? "none" : "block";
            this.backBtnDiv.style.display = this.showBackButton() ? "block" : "none";
            if (wp.chromeVisible)
                this.wallContainer.classList.remove('no-bar');
            else
                this.wallContainer.classList.add('no-bar');
            this.wallContainer.style.display = element ? "none" : "block";
            this.fullScreenBtnRow.style.display = (TDev.Browser.screenshots || element) ? "block" : "none";
            this.bottomBtnsDiv.style.display = (element || !this.bottomBtnsDiv.hasChildNodes()) ? "none" : "block";
            for (var i = 0; i < this.bottomBtnsDiv.children.length; ++i)
                this.bottomBtnsDiv.children[i].setFlag('disabled', isStopped);
        };
        RuntimeHostBase.prototype.applyWallStyle = function () {
            var w = this.getWall();
            w.className = "wallWithColumns";
            var h = TDev.SizeMgr.windowHeight;
            TDev.Util.setTransform(w, "none");
            TDev.Util.setupHDragToScroll(TDev.elt("wallContainer"));
            TDev.Util.resetDragToScroll(w);
            this.wallOrientation = 0;
            this.wallWidth = 18.5 * TDev.SizeMgr.topFontSize * 0.8;
            this.wallHeight = this.userWallHeight();
        };
        RuntimeHostBase.prototype.publishSizeUpdate = function () {
            if (this.currentRt) {
                var p = this.currentRt.getCurrentPage();
                if (p)
                    this.applyPageAttributes(p);
            }
            TDev.WallPage.applySizeUpdate(TDev.elt("wallOverlay"));
        };
        RuntimeHostBase.prototype.additionalButtons = function () {
            return [];
        };
        RuntimeHostBase.prototype.additionalFullScreenButtons = function () {
            return [];
        };
        RuntimeHostBase.prototype.notifyRunState = function () {
            this.updateButtonsVisibility();
        };
        RuntimeHostBase.prototype.notifyBreakpointHit = function (bp) {
        };
        RuntimeHostBase.prototype.notifyBreakpointContinue = function () {
        };
        RuntimeHostBase.prototype.notifyTutorial = function (cmd) {
        };
        RuntimeHostBase.prototype.agreeTermsOfUseAsync = function () {
            return TDev.Promise.as();
        };
        RuntimeHostBase.prototype.keyDown = function (e) {
            return this.keyboard.keyDown(e);
        };
        RuntimeHostBase.prototype.keyUp = function (e) {
            return this.keyboard.keyUp(e);
        };
        RuntimeHostBase.prototype.clearCss = function () {
            this.cssSetup = false;
            TDev.Util.childNodes(document.head).forEach(function (ch) {
                if (ch.getAttribute && ch.getAttribute("data-td-css"))
                    document.head.removeChild(ch);
            });
        };
        RuntimeHostBase.prototype.importCss = function (css) {
            this.cssSetup = true;
            if (css) {
                var fileref = document.createElement("style");
                fileref.appendChild(document.createTextNode(css));
                fileref.setAttribute("data-td-css", "yes");
                document.head.appendChild(fileref);
            }
        };
        RuntimeHostBase.prototype.showWall = function () {
            var _this = this;
            TDev.Ticker.dbg("showWall");
            var back = TDev.HTML.mkRoundButton("svg:back,currentColor", TDev.lf("back"), 289 /* wallBack */, function () { return _this.backBtnHandler(); });
            this.keyboard = new TDev.RT.RuntimeKeyboard(this.currentRt);
            this.clearCss();
            if (!TDev.SizeMgr.splitScreen) {
                var keyMgr = TDev.KeyboardMgr.instance;
                this.wallVisible = true;
                if (this.keyState == null)
                    this.keyState = keyMgr.saveState();
                keyMgr.btnShortcut(back, "Esc");
                keyMgr.register("*keydown*", function (e) { return _this.keyDown(e); });
                keyMgr.register("*keyup*", function (e) { return _this.keyUp(e); });
            }
            this.backBtnDiv = TDev.div("wallBack", back);
            this.scriptTitleDiv.setChildren([this.currentRt.compiled.scriptTitle]);
            this.cloudContainer = TDev.div("inlineBlock hidden", this.cloudSymbol, this.cloudStatus);
            this.cloudContainer.withClick(function () {
                if (_this.cs_hasCloudState)
                    TDev.RT.CloudData.sessionInfoAsync(_this.currentRt);
            });
            this.wallContainer = TDev.divId("wallContainer", "pane", TDev.divId("theWall", null), TDev.divId("theWallFloat", null));
            var wall = TDev.elt("wallOverlay");
            this.titleContainer.setChildren([this.scriptTitleDiv, this.titleDiv, this.subtitleDiv]);
            this.topBtnRow = TDev.divId("wallBtns", "wallBtnRow", this.backBtnDiv, this.titleContainer, this.cloudContainer, this.additionalButtons());
            this.fullScreenBtnRow = TDev.divId("wallFullScreenBtns", "", this.additionalFullScreenButtons());
            this.bottomBtnsDiv = TDev.divId("wallBottomBtns", "bottomButtons");
            var logoDiv;
            if (TDev.Cloud.config.companyLogoHorizontalUrl)
                logoDiv = TDev.div('wallUpperLogo', TDev.HTML.mkImg(TDev.Cloud.config.companyLogoHorizontalUrl));
            var legalDiv;
            if (this.currentRt && this.currentRt.compiled && this.currentRt.compiled.logoUrl)
                legalDiv = TDev.div('wallLogo', TDev.HTML.mkImg(this.currentRt.compiled.logoUrl));
            this.setFullScreenElement(null);
            this.bgPictureContainer.setChildren([]);
            wall.setChildren([
                this.bgPictureContainer,
                this.wallContainer,
                this.fullScreenContainer,
                this.topBtnRow,
                this.fullScreenBtnRow,
                this.bottomBtnsDiv,
                legalDiv,
                logoDiv
            ]);
            this.computeCopyrightHeight();
            this.wallContainer.style.bottom = this.copyrightHeight + "px";
            var copyright = this.copyrightElement();
            if (copyright) {
                wall.appendChild(copyright);
            }
            this.applyWallStyle();
            wall.style.display = "block";
            wall.style.opacity = "1";
            TDev.Util.showLeftPanel(wall);
            this.wallShown();
        };
        RuntimeHostBase.prototype.getFullScreenCanvas = function () {
            if (this.fullScreenContainer.style.display !== "none") {
                var el = this.fullScreenContainer.firstChild;
                while (el != null && !el.toDataURL)
                    el = el.firstChild;
                var fs = el;
                if (fs != null)
                    return fs;
            }
            return undefined;
        };
        RuntimeHostBase.prototype.toScreenshotCanvas = function () {
            var fs = this.getFullScreenCanvas();
            if (fs != null) {
                try {
                    var page = this.currentRt.getCurrentPage();
                    var bgColor = page.bgColor || 'white';
                    var bgPicture = page.bgPicture;
                    var canvas = document.createElement("canvas");
                    var w = fs.width;
                    var h = fs.height;
                    var f = 1;
                    if (h > w) {
                        if (h > 800)
                            f = 800 / h;
                    }
                    else {
                        if (w > 800)
                            f = 800 / w;
                    }
                    canvas.width = Math.floor(w * f);
                    canvas.height = Math.floor(h * f);
                    var ctx = canvas.getContext("2d");
                    ctx.save();
                    ctx.fillStyle = bgColor;
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    if (bgPicture) {
                        var ww = page.bgPictureWidth;
                        var hh = page.bgPictureHeight;
                        var r = hh / ww;
                        var sr = canvas.height / canvas.width;
                        var left, top;
                        if (r > sr) {
                            hh = ww * sr;
                            left = 0;
                            top = (page.bgPictureHeight - hh) / 2;
                        }
                        else {
                            ww = hh / sr;
                            top = 0;
                            left = (page.bgPictureWidth - ww) / 2;
                        }
                        ctx.drawImage(bgPicture, left, top, ww, hh, 0, 0, canvas.width, canvas.height);
                    }
                    ctx.drawImage(fs, 0, 0, canvas.width, canvas.height);
                    ctx.restore();
                    return canvas;
                }
                catch (e) {
                }
            }
            return undefined;
        };
        RuntimeHostBase.prototype.otherwiseBack = function () {
        };
        RuntimeHostBase.prototype.backBtnHandler = function () {
            TDev.Ticker.dbg("history.back from RuntimeHostBase.backBtnHandler");
            if (TDev.Browser.notifyBackToHost && this.currentRt.getPageCount() == 1)
                TDev.Util.externalNotify("exit");
            else
                TDev.Util.goBack();
        };
        RuntimeHostBase.prototype.notifyPageButtonUpdate = function () {
            this.bottomBtnsDiv.removeAllChildren();
            var page = this.currentRt.getCurrentPage();
            for (var i = 0; i < page.buttons.length; i++) {
                var button = page.buttons[i];
                this.bottomBtnsDiv.appendChild(button.getElement());
            }
            if (page.buttons.length > 0) {
                this.bottomBtnsDiv.style.display = 'block';
                this.getWall().firstChild.style.paddingBottom = '6em';
            }
            else {
                this.bottomBtnsDiv.style.display = 'none';
                this.getWall().firstChild.style.paddingBottom = null;
            }
            this.notifyRunState();
        };
        RuntimeHostBase.prototype.notifyPagePush = function () {
            var _this = this;
            this.notifyPageButtonUpdate();
            if (this.currentRt.getPageCount() > 1) {
                var p = this.currentRt.getCurrentPage();
                if (!TDev.SizeMgr.splitScreen)
                    TDev.Screen.pushModalHash("page" + p.id, function () {
                        _this.currentRt.popPagesIncluding(p);
                    });
            }
        };
        RuntimeHostBase.prototype.notifyPagePop = function (p) {
            this.notifyPageButtonUpdate();
            if (!TDev.SizeMgr.splitScreen)
                TDev.Screen.popModalHash("page" + p.id);
        };
        RuntimeHostBase.prototype.notifyStopAsync = function () {
            TDev.Ticker.dbg("notifyStop");
            var p = this.currentRt.saveDataAsync();
            this.notifyRunState();
            if (!TDev.SizeMgr.splitScreen && this.backBtnDiv && this.backBtnDiv.firstChild)
                TDev.KeyboardMgr.instance.btnShortcut(this.backBtnDiv.firstChild, "Esc");
            return p;
        };
        RuntimeHostBase.prototype.updateCloudState = function (hasCloudState, type, status) {
            if (hasCloudState !== this.cs_hasCloudState || type !== this.cs_type || status !== this.cs_status) {
                if (!hasCloudState)
                    this.cloudSymbol.setChildren([]);
                else {
                    var svg = TDev.SVG.getCloudSymbol(this.cs_color, type, status === "connected", 1.5);
                    this.cloudSymbol.setChildren(svg);
                }
                this.cs_hasCloudState = hasCloudState;
                this.cs_type = type;
                if (this.cs_hasCloudState)
                    this.cloudContainer.classList.remove("hidden");
                else
                    this.cloudContainer.classList.add("hidden");
            }
            if (status !== this.cs_status) {
                this.cloudStatus.setChildren(status);
                this.cs_status = status;
            }
        };
        RuntimeHostBase.prototype.updateCloudStateColor = function (color) {
            if (this.cs_color != color) {
                if (!this.cs_hasCloudState)
                    this.cloudSymbol.setChildren([]);
                else {
                    var svg = TDev.SVG.getCloudSymbol(color, this.cs_type, this.cs_status === "connected", 1.5);
                    this.cloudSymbol.setChildren(svg);
                }
                this.cs_color = color;
            }
        };
        RuntimeHostBase.prototype.attachProfilingInfo = function (profile) {
        };
        RuntimeHostBase.prototype.attachCoverageInfo = function (profile, showCoverage) {
        };
        RuntimeHostBase.prototype.attachDebuggingInfo = function (runMap, stackTrace, errorMessage) {
        };
        RuntimeHostBase.prototype.canEditCode = function () {
            return false;
        };
        RuntimeHostBase.prototype.canDebugCode = function () {
            return false;
        };
        RuntimeHostBase.prototype.fixErrorIn = function (stableName, error) {
        };
        RuntimeHostBase.prototype.wallHidden = function () {
        };
        RuntimeHostBase.prototype.wallShown = function () {
        };
        RuntimeHostBase.prototype.hideWallAsync = function () {
            var _this = this;
            TDev.Ticker.dbg("hideWallAsync");
            if (this.keyState)
                TDev.KeyboardMgr.instance.loadState(this.keyState);
            if (!this.wallVisible) {
                return TDev.Promise.as();
            }
            this.clearCss();
            var wall = TDev.elt("wallOverlay");
            this.keyState = null;
            this.wallHidden();
            return TDev.Util.animAsync("fadeOut", 200, wall).then(function () {
                _this.wallVisible = false;
                wall.style.display = "none";
            });
        };
        RuntimeHostBase.prototype.goBack = function () {
            TDev.Ticker.dbg("history.back from RuntimeHostBase.goBack");
            TDev.Util.goBack();
        };
        RuntimeHostBase.prototype.notifyHideWall = function () {
            var _this = this;
            TDev.Ticker.dbg("notifyHideWall");
            this.hideWallAsync().done(function () {
                var f = TDev.onWallClose;
                if (!!f) {
                    TDev.onWallClose = null;
                    f();
                }
                _this.goBack();
            });
        };
        RuntimeHostBase.prototype.exceptionActions = function (e) {
            return null;
        };
        RuntimeHostBase.prototype.attachScriptStackTrace = function (bug) {
        };
        RuntimeHostBase.prototype.debugModeEnabled = function () {
            return false;
        };
        RuntimeHostBase.prototype.exceptionHandler = function (e) {
            var _this = this;
            TDev.Ticker.dbg("wallExceptionHandler");
            e.includeSource = true;
            var bug = TDev.Ticker.mkBugReport(e, "runtime error");
            var msg = bug.exceptionMessage;
            var runMap = this.currentRt.runMap;
            var stack = TDev.PackedStackTrace.buildFrom(this.currentRt.getStackTrace());
            TDev.RT.App.logException(e);
            var actions = this.exceptionActions(e) || {};
            var debugAction = actions.debug || TDev.Util.doNothing;
            var stackTraceAction = actions.stack || TDev.Util.doNothing;
            var cancelAction = TDev.Util.doNothing;
            var error = ((e.isUserError && (e.message || e.name)) || "") + "";
            function frown(d) {
                d.addFirst(TDev.div("floatingFrown", ":("));
            }
            if (this.canEditCode() && !!e.syntaxErrorDeclName) {
                this.fixErrorIn(e.syntaxErrorDeclName, error);
            }
            else if (!!e.isUserError) {
                this.attachDebuggingInfo(runMap, stack, msg);
                if (!this.canDebugCode())
                    stackTraceAction();
                else {
                    var dial = TDev.ModalDialog.buttons(TDev.lf("the script crashed"), TDev.lf("do you want do debug it?"), "", error, TDev.HTML.mkButton(TDev.lf("debug"), function () {
                        TDev.tick(473 /* crashDialogDebug */);
                        dial.dismiss();
                        debugAction();
                    }), TDev.HTML.mkButton(TDev.lf("see code"), function () {
                        dial.dismiss();
                        stackTraceAction();
                    }));
                    dial.fullYellow();
                    frown(dial);
                }
            }
            else {
                this.attachScriptStackTrace(bug);
                TDev.Util.sendErrorReport(bug);
                var jsinfo = TDev.dbg ? TDev.div("inlineBlock", TDev.HTML.mkButton(TDev.lf("js info (dbg)"), function () {
                    jsinfo.className = "";
                    var addInfo = bug.stackTrace ? bug.stackTrace : "(none available)";
                    TDev.Browser.setInnerHTML(jsinfo, TDev.Util.formatText(addInfo));
                })) : undefined;
                var dial = TDev.ModalDialog.buttons("Touch Develop crashed", this.canDebugCode() ? "do you want do debug the script?" : null, null, null, this.canDebugCode() ? TDev.HTML.mkButton(TDev.lf("debug"), function () {
                    dial.dismiss();
                    _this.attachDebuggingInfo(runMap, stack, msg);
                    debugAction();
                }) : null, jsinfo, TDev.HTML.mkButton(TDev.lf("cancel"), function () {
                    dial.dismiss();
                }));
                dial.fullYellow();
                frown(dial);
            }
        };
        return RuntimeHostBase;
    })();
    TDev.RuntimeHostBase = RuntimeHostBase;
})(TDev || (TDev = {}));

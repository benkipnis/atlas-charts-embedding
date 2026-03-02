(function () {
  "use strict";

  const API_BASE = "";
  const TOKEN_PREVIEW_LEN = 60;

  function byId(id) {
    return document.getElementById(id);
  }

  function getIframeUrl(baseUrl, dashboardId) {
    baseUrl = (baseUrl || "").trim().replace(/\/$/, "");
    dashboardId = (dashboardId || "").trim();
    if (!baseUrl || !dashboardId) return null;
    return baseUrl + "/embed/dashboards?id=" + encodeURIComponent(dashboardId) + "&autoRefresh=true&maxDataAge=60";
  }

  // --- Commands & responses panel (right column) ---
  var commandsEl = byId("commands-output");
  var responsesEl = byId("responses-output");
  var lastIframeCommands = "";
  var lastIframeResponses = "";
  var lastSdkCommands = "";
  var lastSdkResponses = "";

  function setCommandsResponses(commands, responses) {
    commandsEl.textContent = commands || "Load a dashboard to see the exact iframe or SDK code used.";
    responsesEl.textContent = responses || "Responses will appear here (abbreviated when long).";
    commandsEl.classList.toggle("empty", !commands);
    responsesEl.classList.toggle("empty", !responses);
  }

  function showStoredCommandsForTab(tabName) {
    if (tabName === "iframe") {
      setCommandsResponses(lastIframeCommands, lastIframeResponses);
    } else {
      setCommandsResponses(lastSdkCommands, lastSdkResponses);
    }
  }

  function abbreviateToken(token) {
    if (!token || token.length <= TOKEN_PREVIEW_LEN) return token;
    return token.slice(0, TOKEN_PREVIEW_LEN) + "... (" + token.length + " chars total)";
  }

  // --- Tabs ---
  const tabs = document.querySelectorAll("[data-tab]");
  const panels = document.querySelectorAll(".panel");

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var targetId = "panel-" + tab.getAttribute("data-tab");
      var tabName = tab.getAttribute("data-tab");
      tabs.forEach(function (t) {
        t.classList.toggle("active", t === tab);
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      panels.forEach(function (panel) {
        panel.classList.toggle("active", panel.id === targetId);
      });
      showStoredCommandsForTab(tabName);
    });
  });

  // --- Unauthenticated (iframe) ---
  const iframeLoadBtn = byId("iframe-load");
  const iframeBaseUrl = byId("iframe-base-url");
  const iframeDashboardId = byId("iframe-dashboard-id");
  const iframePlaceholder = byId("iframe-placeholder");
  const iframeChart = byId("iframe-chart");

  iframeLoadBtn.addEventListener("click", function () {
    var url = getIframeUrl(iframeBaseUrl.value, iframeDashboardId.value);
    if (!url) {
      iframePlaceholder.textContent = "Please enter both Charts Base URL and Dashboard ID.";
      iframePlaceholder.style.display = "flex";
      iframeChart.style.display = "none";
      iframeChart.src = "";
      return;
    }
    var baseUrl = (iframeBaseUrl.value || "").trim().replace(/\/$/, "");
    var dashboardId = (iframeDashboardId.value || "").trim();
    var iframeHtml = '<iframe style="border: none; border-radius: 2px; box-shadow: 0 2px 10px 0 rgba(70,76,79,.2);" width="640" height="480" src="' + url + '"></iframe>';
    lastIframeCommands = iframeHtml;
    lastIframeResponses = "— No API call. The browser loads the URL directly inside the iframe.\n\nURL loaded:\n" + url;
    setCommandsResponses(lastIframeCommands, lastIframeResponses);
    iframeChart.src = url;
    iframeChart.style.display = "block";
    iframePlaceholder.style.display = "none";
  });

  // --- Authenticated (SDK) ---
  const sdkLoadBtn = byId("sdk-load");
  const sdkBaseUrl = byId("sdk-base-url");
  const sdkDashboardId = byId("sdk-dashboard-id");
  const sdkSigningKey = byId("sdk-signing-key");
  const sdkError = byId("sdk-error");
  const sdkPlaceholder = byId("sdk-placeholder");
  const sdkDashboardNode = byId("sdk-dashboard-node");

  async function getToken(signingKey) {
    const res = await fetch(API_BASE + "/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ signingKey: signingKey }),
    });
    if (!res.ok) {
      const data = await res.json().catch(function () { return {}; });
      throw new Error(data.error || "Failed to get token");
    }
    const data = await res.json();
    return data.bearerToken;
  }

  function escapeForDisplay(s) {
    return (s || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "").replace(/\n/g, "\\n");
  }

  function buildSdkCommands(baseUrl, dashboardId, signingKey) {
    return (
      "// Signing key is provided directly in the UI (not via an API).\n\n" +
      "const sdk = new ChartsEmbedSDK({\n" +
      "  baseUrl: \"" + escapeForDisplay(baseUrl) + "\",\n" +
      "  getUserToken: () => getToken(signingKey)  // returns a JWT signed with your key\n" +
      "});\n\n" +
      "const dashboard = sdk.createDashboard({\n" +
      "  dashboardId: \"" + escapeForDisplay(dashboardId) + "\",\n" +
      "  height: \"560px\"\n" +
      "});\n\n" +
      "await dashboard.render(document.getElementById(\"sdk-dashboard-node\"));"
    );
  }

  sdkLoadBtn.addEventListener("click", async function () {
    var baseUrl = (sdkBaseUrl.value || "").trim().replace(/\/$/, "");
    var dashboardId = (sdkDashboardId.value || "").trim();
    var signingKey = (sdkSigningKey.value || "").trim();

    sdkError.style.display = "none";
    sdkError.textContent = "";

    if (!baseUrl || !dashboardId) {
      sdkError.textContent = "Please enter Charts Base URL and Dashboard ID.";
      sdkError.style.display = "block";
      return;
    }
    if (!signingKey) {
      sdkError.textContent = "Please enter JWT signing key.";
      sdkError.style.display = "block";
      return;
    }

    sdkLoadBtn.disabled = true;
    sdkLoadBtn.textContent = "Loading…";

    var tokenPreview = "";
    try {
      var token = await getToken(signingKey);
      tokenPreview = abbreviateToken(token);
    } catch (err) {
      sdkError.textContent = err.message || "Failed to get token.";
      sdkError.style.display = "block";
      sdkLoadBtn.disabled = false;
      sdkLoadBtn.textContent = "Load dashboard";
      return;
    }

    lastSdkCommands = buildSdkCommands(baseUrl, dashboardId, signingKey);
    lastSdkResponses =
      "getUserToken() supplies a JWT (signed with your key).\n\n" +
      "dashboard.render(container) → SDK injects an iframe; Charts validates the JWT and serves the dashboard.";
    setCommandsResponses(lastSdkCommands, lastSdkResponses);

    try {
      var ChartsEmbedSDK = window.ChartsEmbedSDK;
      if (!ChartsEmbedSDK) {
        throw new Error("Charts Embed SDK not loaded.");
      }

      var sdk = new ChartsEmbedSDK({
        baseUrl: baseUrl,
        getUserToken: function () {
          return getToken(sdkSigningKey.value.trim());
        },
      });

      sdkDashboardNode.innerHTML = "";
      sdkDashboardNode.style.display = "block";
      sdkPlaceholder.style.display = "none";

      var dashboard = sdk.createDashboard({
        dashboardId: dashboardId,
        height: "560px",
      });
      await dashboard.render(sdkDashboardNode);
    } catch (err) {
      sdkError.textContent = err.message || "Failed to load dashboard.";
      sdkError.style.display = "block";
      sdkPlaceholder.style.display = "flex";
      sdkDashboardNode.style.display = "none";
      sdkDashboardNode.innerHTML = "";
    }

    sdkLoadBtn.disabled = false;
    sdkLoadBtn.textContent = "Load dashboard";
  });
})();

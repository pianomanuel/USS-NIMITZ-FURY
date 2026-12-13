
      /* ---------- Stories library ----------
         The full library (1,793 records) lives in stories.json,,
         copied verbatim from the verified dataset
         site-stories-2026-12-01.json: 1,153 Jira PMC stories, 601
         conversation stories (400–1000), and 39 Captain's-calls drafts.
         Record text is rendered with textContent only — descriptions are
         never injected as HTML. */
      var STORY_PAGE_SIZE = 48;
      var STORIES = null;
      var storiesLoading = false;
      var storiesShown = STORY_PAGE_SIZE;

      var SOURCE_NAMES = {
        "jira-pmc": "Jira · PMC",
        "conversation": "Conversation",
        "captains-draft": "Captain's-calls draft"
      };

      var storySearchInput = document.getElementById("storySearchInput");
      var storyTypeFilter = document.getElementById("storyTypeFilter");
      var storyStatusFilter = document.getElementById("storyStatusFilter");
      var storySourceFilter = document.getElementById("storySourceFilter");
      var storyFilterStatus = document.getElementById("storyFilterStatus");
      var storyFilterStatusText = document.getElementById("storyFilterStatusText");
      var storyState = document.getElementById("storyState");
      var storyStateText = document.getElementById("storyStateText");
      var storyList = document.getElementById("storyList");
      var storyMoreRow = document.getElementById("storyMoreRow");
      var storyMoreBtn = document.getElementById("storyMoreBtn");

      function storyStatusKey(raw) {
        var v = (raw || "").toLowerCase();
        if (v === "done") return "done";
        if (v === "in progress") return "inprogress";
        if (v === "to do") return "todo";
        if (v.indexOf("draft") === 0) return "draft";
        return v;
      }
      function storyStatusClass(raw) {
        var k = storyStatusKey(raw);
        if (k === "done") return "st-done";
        if (k === "inprogress") return "st-prog";
        if (k === "draft") return "st-draft";
        return "";
      }
      function fmtStoryDate(iso) {
        if (!iso) return "";
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
        if (!m) return "";
        var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return months[parseInt(m[2], 10) - 1] + " " + parseInt(m[3], 10) + ", " + m[1];
      }
      function storyFiltersActive() {
        return storySearchInput.value.trim() !== "" || storyTypeFilter.value !== "all" ||
          storyStatusFilter.value !== "all" || storySourceFilter.value !== "all";
      }
      function storyMatches(s) {
        if (storyTypeFilter.value !== "all" && s.type !== storyTypeFilter.value) return false;
        if (storyStatusFilter.value !== "all" && storyStatusKey(s.status) !== storyStatusFilter.value) return false;
        if (storySourceFilter.value !== "all" && s.source !== storySourceFilter.value) return false;
        var q = storySearchInput.value.trim().toLowerCase();
        if (q) {
          var hay = [s.id, s.title, s.type, s.status, s.epic, s.parent,
            (s.labels || []).join(" "), SOURCE_NAMES[s.source] || s.source,
            s.description || ""].join(" ").toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      }

      function makeBadge(text, cls, withDot) {
        var b = document.createElement("span");
        b.className = "badge" + (cls ? " " + cls : "");
        if (withDot) {
          var d = document.createElement("span");
          d.className = "dot";
          d.setAttribute("aria-hidden", "true");
          b.appendChild(d);
        }
        b.appendChild(document.createTextNode(text));
        return b;
      }

      function makeStoryCard(s) {
        var card = document.createElement("article");
        card.className = "story-card panel-3d";

        var idEl = document.createElement("span");
        idEl.className = "s-id";
        idEl.textContent = s.id;
        card.appendChild(idEl);

        var h = document.createElement("h3");
        h.textContent = s.title;
        card.appendChild(h);

        var meta = document.createElement("div");
        meta.className = "story-meta";
        if (s.type) meta.appendChild(makeBadge(s.type, "", false));
        if (s.status) meta.appendChild(makeBadge(s.status, storyStatusClass(s.status), true));
        if (s.priority) meta.appendChild(makeBadge("Priority: " + s.priority, "", false));
        meta.appendChild(makeBadge(SOURCE_NAMES[s.source] || s.source, "src", false));
        card.appendChild(meta);

        var desc = document.createElement("p");
        desc.className = "story-desc";
        var full = (s.description || "").trim();
        if (full) {
          if (full.length > 300) {
            var shortText = full.slice(0, 300).replace(/\s+\S*$/, "") + "…";
            desc.textContent = shortText;
            var toggle = document.createElement("button");
            toggle.type = "button";
            toggle.className = "clear-btn";
            toggle.textContent = "Read the full story";
            var expanded = false;
            toggle.addEventListener("click", function () {
              expanded = !expanded;
              desc.textContent = expanded ? full : shortText;
              toggle.textContent = expanded ? "Show less" : "Read the full story";
            });
            card.appendChild(desc);
            card.appendChild(toggle);
          } else {
            desc.textContent = full;
            card.appendChild(desc);
          }
        } else {
          desc.classList.add("empty");
          desc.textContent = "No description on record.";
          card.appendChild(desc);
        }

        var footParts = [];
        if (s.epic) footParts.push("Epic " + s.epic);
        if (s.parent && s.parent !== s.epic) footParts.push("Parent " + s.parent);
        if (s.labels && s.labels.length) footParts.push("Labels: " + s.labels.join(", "));
        var when = fmtStoryDate(s.created);
        if (when) footParts.push(when);
        if (footParts.length) {
          var foot = document.createElement("p");
          foot.className = "story-foot";
          foot.textContent = footParts.join(" · ");
          card.appendChild(foot);
        }
        return card;
      }

      function renderStories() {
        if (!STORIES) return;
        var results = STORIES.filter(storyMatches);
        storyList.innerHTML = "";
        if (storyFiltersActive()) {
          storyFilterStatus.hidden = false;
          storyFilterStatusText.textContent = results.length.toLocaleString("en-US") + " of " +
            STORIES.length.toLocaleString("en-US") + " stories match.";
        } else {
          storyFilterStatus.hidden = true;
        }
        if (results.length === 0) {
          storyMoreRow.hidden = true;
          var box = document.createElement("div");
          box.className = "no-match panel-3d";
          box.setAttribute("role", "status");
          box.innerHTML = '<p class="nm-title">No stories match that search.</p>' +
            '<p class="nm-sub">Nothing in the library fits all of those at once. Loosen a filter, or clear the search to see all 1,793 stories again.</p>';
          var cb = document.createElement("button");
          cb.type = "button";
          cb.className = "clear-btn";
          cb.textContent = "Clear search & filters";
          cb.addEventListener("click", clearStoryFilters);
          box.appendChild(cb);
          storyList.appendChild(box);
          return;
        }
        var frag = document.createDocumentFragment();
        results.slice(0, storiesShown).forEach(function (s) { frag.appendChild(makeStoryCard(s)); });
        storyList.appendChild(frag);
        var remaining = results.length - storiesShown;
        storyMoreRow.hidden = remaining <= 0;
        if (remaining > 0) {
          storyMoreBtn.textContent = "Show more stories (" + remaining.toLocaleString("en-US") + " more)";
        }
      }

      function populateTypeFilter() {
        var seen = {};
        STORIES.forEach(function (s) { if (s.type) seen[s.type] = true; });
        Object.keys(seen).sort().forEach(function (t) {
          var opt = document.createElement("option");
          opt.value = t;
          opt.textContent = t;
          storyTypeFilter.appendChild(opt);
        });
      }

      function showStoryError() {
        storyState.hidden = false;
        storyStateText.textContent = "The story library couldn't be loaded. Check your connection, then try again.";
        var retry = document.createElement("button");
        retry.type = "button";
        retry.className = "clear-btn";
        retry.textContent = "Try loading the library again";
        retry.addEventListener("click", function () {
          storyStateText.textContent = "Loading the library…";
          retry.remove();
          loadStories();
        });
        storyState.appendChild(retry);
      }

      function loadStories() {
        if (STORIES || storiesLoading) return;
        storiesLoading = true;
        fetch("stories.json")
          .then(function (r) {
            if (!r.ok) throw new Error("stories.json: " + r.status);
            return r.json();
          })
          .then(function (data) {
            storiesLoading = false;
            STORIES = data;
            populateTypeFilter();
            storyState.hidden = true;
            renderStories();
          })
          .catch(function () {
            storiesLoading = false;
            showStoryError();
          });
      }

      function clearStoryFilters() {
        storySearchInput.value = "";
        storyTypeFilter.value = "all";
        storyStatusFilter.value = "all";
        storySourceFilter.value = "all";
        storiesShown = STORY_PAGE_SIZE;
        renderStories();
      }
      function onStoryFilterChange() {
        storiesShown = STORY_PAGE_SIZE;
        renderStories();
      }
      storySearchInput.addEventListener("input", onStoryFilterChange);
      storyTypeFilter.addEventListener("change", onStoryFilterChange);
      storyStatusFilter.addEventListener("change", onStoryFilterChange);
      storySourceFilter.addEventListener("change", onStoryFilterChange);
      document.getElementById("clearStoryFilters").addEventListener("click", clearStoryFilters);
      storyMoreBtn.addEventListener("click", function () {
        storiesShown += STORY_PAGE_SIZE;
        renderStories();
      });

      loadStories();
    
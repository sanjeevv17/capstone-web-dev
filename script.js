    (function () {
      const STORAGE_KEY = "cgpa-compass-semesters";
      const form = document.getElementById("semester-form");
      const courseList = document.getElementById("course-list");
      const template = document.getElementById("course-template");
      const errorMessage = document.getElementById("error-message");
      const historyList = document.getElementById("history-list");
      const clearButton = document.getElementById("clear-history");
      let semesters = loadSemesters();

      function loadSemesters() {
        try {
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
          return Array.isArray(saved) ? saved.filter(function (item) {
            return item && typeof item.name === "string" && Number.isFinite(item.points) &&
              Number.isFinite(item.credits) && item.credits > 0 && Number.isFinite(item.gpa);
          }) : [];
        } catch (error) {
          errorMessage.textContent = "Saved data could not be read. You can still add a semester.";
          return [];
        }
      }

      function addCourse() {
        const row = template.content.firstElementChild.cloneNode(true);
        row.querySelector(".remove-button").addEventListener("click", function () {
          if (courseList.children.length === 1) {
            row.querySelectorAll("input").forEach(function (input) { input.value = ""; });
            row.querySelector(".course-grade").value = "";
          } else {
            row.remove();
          }
          errorMessage.textContent = "";
        });
        courseList.appendChild(row);
        return row;
      }

      function readCourses() {
        const rows = Array.from(courseList.querySelectorAll(".course-row"));
        if (rows.length === 0) return { error: "Add at least one subject to continue." };
        let totalCredits = 0;
        let totalPoints = 0;

        for (let index = 0; index < rows.length; index += 1) {
          const row = rows[index];
          const creditsInput = row.querySelector(".course-credits");
          const gradeInput = row.querySelector(".course-grade");
          const credits = Number(creditsInput.value);
          if (!creditsInput.value || !Number.isFinite(credits) || credits <= 0 || credits > 30) {
            return { error: "Enter valid credits (more than 0 and no more than 30) for subject " + (index + 1) + ".", focus: creditsInput };
          }
          if (gradeInput.value === "") {
            return { error: "Choose a grade for subject " + (index + 1) + ".", focus: gradeInput };
          }
          totalCredits += credits;
          totalPoints += credits * Number(gradeInput.value);
        }
        return { credits: totalCredits, points: totalPoints, gpa: totalPoints / totalCredits };
      }

      function saveSemesters() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(semesters));
          return true;
        } catch (error) {
          errorMessage.textContent = "Could not save to this browser. Check available storage and try again.";
          return false;
        }
      }

      function renderHistory() {
        historyList.replaceChildren();
        document.getElementById("history-count").textContent = String(semesters.length);
        clearButton.hidden = semesters.length === 0;
        if (semesters.length === 0) {
          const empty = document.createElement("div");
          empty.className = "history-empty";
          empty.textContent = "No semesters saved yet.";
          historyList.appendChild(empty);
        } else {
          semesters.forEach(function (semester) {
            const item = document.createElement("div");
            item.className = "history-item";
            const info = document.createElement("div");
            const name = document.createElement("div");
            name.className = "history-semester";
            name.textContent = semester.name;
            const meta = document.createElement("div");
            meta.className = "history-meta";
            meta.textContent = semester.credits + " credits";
            const gpa = document.createElement("div");
            gpa.className = "history-gpa";
            gpa.textContent = semester.gpa.toFixed(2);
            info.append(name, meta);
            item.append(info, gpa);
            historyList.appendChild(item);
          });
        }

        const totalCredits = semesters.reduce(function (sum, semester) { return sum + semester.credits; }, 0);
        const totalPoints = semesters.reduce(function (sum, semester) { return sum + semester.points; }, 0);
        const cgpaValue = document.getElementById("cgpa-value");
        cgpaValue.textContent = totalCredits ? (totalPoints / totalCredits).toFixed(2) : "—";
        document.getElementById("cgpa-caption").textContent = totalCredits ? "Based on " + totalCredits + " completed credits" : "No results saved yet";
        document.getElementById("semester-count").textContent = String(semesters.length);
        document.getElementById("total-credits").textContent = String(totalCredits);
      }

      document.getElementById("add-course").addEventListener("click", function () {
        addCourse().querySelector(".course-name").focus();
      });
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        errorMessage.textContent = "";
        errorMessage.classList.remove("success");
        const name = document.getElementById("semester-name").value.trim();
        if (!name) {
          errorMessage.textContent = "Enter a name for this semester.";
          document.getElementById("semester-name").focus();
          return;
        }

        const result = readCourses();
        if (result.error) {
          errorMessage.textContent = result.error;
          if (result.focus) result.focus.focus();
          return;
        }

        const previousSemesters = semesters.slice();
        const semester = {
          name: name,
          credits: result.credits,
          points: result.points,
          gpa: result.gpa
        };
        const existingIndex = semesters.findIndex(function (item) {
          return item.name.toLowerCase() === name.toLowerCase();
        });
        if (existingIndex >= 0) semesters[existingIndex] = semester;
        else semesters.push(semester);

        if (!saveSemesters()) {
          semesters = previousSemesters;
          return;
        }
        renderHistory();
        courseList.replaceChildren();
        addCourse();
        errorMessage.textContent = "Semester saved.";
        errorMessage.classList.add("success");
      });

      clearButton.addEventListener("click", function () {
        if (!window.confirm("Clear all saved semester results? This cannot be undone.")) return;
        const previous = semesters;
        semesters = [];
        if (!saveSemesters()) {
          semesters = previous;
          return;
        }
        errorMessage.textContent = "";
        errorMessage.classList.remove("success");
        renderHistory();
      });

      addCourse();
      renderHistory();
    }());

/* JJs plumbing y2k — header state + estimate form (single submit, no retries) */
(function () {
  "use strict";

  /* ---- sticky header shadow ---- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---- estimate form ---- */
  var form = document.getElementById("estimate-form");
  if (!form) return;

  var status = document.getElementById("form-status");
  var submitBtn = form.querySelector('button[type="submit"]');
  var nameInput = document.getElementById("f-name");
  var phoneInput = document.getElementById("f-phone");
  var emailInput = document.getElementById("f-email");
  var messageInput = document.getElementById("f-message");
  var sending = false;
  var sent = false;

  function setStatus(message, kind) {
    if (!status) return;
    status.textContent = message;
    status.classList.remove("is-ok", "is-error");
    if (kind) status.classList.add(kind);
    status.classList.add("is-visible");
  }

  function clearStatus() {
    if (!status) return;
    status.textContent = "";
    status.classList.remove("is-visible", "is-ok", "is-error");
  }

  function mark(field, invalid) {
    if (!field) return;
    if (invalid) {
      field.setAttribute("aria-invalid", "true");
    } else {
      field.removeAttribute("aria-invalid");
    }
  }

  function emailLooksValid(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  }

  function phoneLooksValid(value) {
    var digits = value.replace(/\D/g, "");
    return digits.length >= 7 && digits.length <= 15;
  }

  function validate() {
    var problems = [];
    var firstBad = null;

    var hasName = nameInput && nameInput.value.trim().length > 0;
    mark(nameInput, !hasName);
    if (!hasName) {
      problems.push("your name");
      firstBad = firstBad || nameInput;
    }

    var phoneValue = phoneInput ? phoneInput.value.trim() : "";
    var emailValue = emailInput ? emailInput.value.trim() : "";
    var phoneOk = phoneValue !== "" && phoneLooksValid(phoneValue);
    var emailOk = emailValue !== "" && emailLooksValid(emailValue);
    var contactOk = phoneOk || emailOk;

    mark(phoneInput, phoneValue !== "" && !phoneOk);
    mark(emailInput, emailValue !== "" && !emailOk);
    if (!contactOk) {
      problems.push("a phone number or an email address");
      mark(phoneInput, true);
      mark(emailInput, true);
      firstBad = firstBad || (phoneValue === "" && emailValue !== "" ? emailInput : phoneInput);
    }

    var hasMessage = messageInput && messageInput.value.trim().length > 0;
    mark(messageInput, !hasMessage);
    if (!hasMessage) {
      problems.push("where the water line is needed");
      firstBad = firstBad || messageInput;
    }

    return { ok: problems.length === 0, problems: problems, firstBad: firstBad };
  }

  ["input", "blur"].forEach(function (evt) {
    form.addEventListener(
      evt,
      function (e) {
        if (e.target && e.target.getAttribute("aria-invalid") === "true") {
          validate();
        }
      },
      true
    );
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (sending || sent) return;

    var check = validate();
    if (!check.ok) {
      setStatus("Please add " + check.problems.join(", ") + ".", "is-error");
      if (check.firstBad && typeof check.firstBad.focus === "function") check.firstBad.focus();
      return;
    }

    clearStatus();
    sending = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending\u2026";
    }

    var data = new FormData(form);
    data.set("_page", window.location.href);

    var release = function (message, kind) {
      sending = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Get a free estimate";
      }
      setStatus(message, kind);
    };

    fetch(form.action, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" }
    }).then(
      function (response) {
        response.json().then(
          function (payload) {
            if (response.ok && payload && payload.ok === true) {
              sending = false;
              sent = true;
              if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Message sent";
              }
              setStatus("Thanks, your message was sent.", "is-ok");
            } else {
              release(
                "Sorry \u2014 that did not send. Please check the fields and try again.",
                "is-error"
              );
            }
          },
          function () {
            release(
              "We could not confirm your message was sent \u2014 it may have been saved. Your details are still here if you want to send it again.",
              "is-error"
            );
          }
        );
      },
      function () {
        release(
          "We could not confirm your message was sent \u2014 it may have been saved. Your details are still here if you want to send it again.",
          "is-error"
        );
      }
    );
  });
})();

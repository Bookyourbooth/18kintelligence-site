/**
 * A tick box nobody sees, to catch bots that tick everything. It used to be a text box, and a phone can fill one of those
 * in by itself: in December 2026 one did, and the site threw a real sign-up away while telling them it had worked.
 */
export function BotTrap() {
  return (
    <div className="hp" aria-hidden="true">
      <label>
        <input name="trap" type="checkbox" tabIndex={-1} />
        Leave this unticked
      </label>
    </div>
  );
}

/**
 * What to tell someone whose hidden box got ticked, or "" to go ahead and send. It unticks the box, so a person who presses
 * the button again gets through. Nobody is ever told it worked when it didn't.
 */
export function trapped(form: HTMLFormElement): string {
  const box = form.elements.namedItem("trap");
  if (!(box instanceof HTMLInputElement) || !box.checked) return "";
  box.checked = false;
  return "That didn't send. Press the button once more.";
}

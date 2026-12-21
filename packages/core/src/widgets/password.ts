export function togglePassword(button: HTMLElement): void {
  const control = button.closest(".jdf-password-control");
  if (!(control instanceof HTMLElement)) throw new TypeError("Missing password control");
  const input = control.querySelector("input");
  if (!(input instanceof HTMLInputElement)) throw new TypeError("Missing password input");
  const visible = input.type === "password";
  input.type = visible ? "text" : "password";
  button.setAttribute("aria-pressed", String(visible));
  button.setAttribute("aria-label", visible ? "Masquer le mot de passe" : "Afficher le mot de passe");
}

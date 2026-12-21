export function bindReset(form: HTMLFormElement, sync: () => void, prepare?: () => void): () => void {
  let timer = 0;
  let active = true;
  const onReset = () => {
    prepare?.();
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (active) sync();
    }, 0);
  };
  form.addEventListener("reset", onReset);
  return () => {
    active = false;
    window.clearTimeout(timer);
    form.removeEventListener("reset", onReset);
  };
}

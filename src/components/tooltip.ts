class FloatingTooltip {
  private el: HTMLDivElement;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'floating-tooltip';
    this.el.setAttribute('role', 'tooltip');
    this.el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.el);
  }

  show(html: string, clientX: number, clientY: number): void {
    this.el.innerHTML = html;
    this.el.classList.add('is-visible');
    this.el.setAttribute('aria-hidden', 'false');
    this.move(clientX, clientY);
  }

  move(clientX: number, clientY: number): void {
    const pad = 14;
    const rect = this.el.getBoundingClientRect();
    let left = clientX + pad;
    let top = clientY + pad;

    if (left + rect.width > window.innerWidth - 12) {
      left = Math.max(12, clientX - rect.width - pad);
    }
    if (top + rect.height > window.innerHeight - 12) {
      top = Math.max(12, clientY - rect.height - pad);
    }

    this.el.style.left = `${left}px`;
    this.el.style.top = `${top}px`;
  }

  hide(): void {
    this.el.classList.remove('is-visible');
    this.el.setAttribute('aria-hidden', 'true');
  }
}

let instance: FloatingTooltip | null = null;

export function getTooltip(): FloatingTooltip {
  if (!instance) {
    instance = new FloatingTooltip();
  }
  return instance;
}

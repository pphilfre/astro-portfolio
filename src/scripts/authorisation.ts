const matrixPicker = document.querySelector<HTMLElement>('[data-model-picker]');
const detail = document.querySelector<HTMLElement>('#matrix-detail');
const matrices = document.querySelectorAll<HTMLElement>('[data-matrix]');
const defaultDetail = detail?.textContent?.trim() ?? '';

if (matrixPicker && detail) {
  const syncMatrix = () => {
    const selected =
      matrixPicker.querySelector<HTMLInputElement>('input:checked');
    if (!selected) return;
    matrices.forEach((matrix) => {
      matrix.hidden = matrix.dataset.matrix !== selected.value;
    });
    detail.textContent = defaultDetail;
  };

  document
    .querySelectorAll<HTMLElement>(
      '[data-static-cell], [data-static-matrix-label]',
    )
    .forEach((cell) => {
      cell.hidden = true;
    });
  document
    .querySelectorAll<HTMLButtonElement>('[data-cell]')
    .forEach((button) => {
      button.hidden = false;
      const describe = () => {
        detail.textContent = button.dataset.cell ?? '';
      };
      button.addEventListener('focus', describe);
      button.addEventListener('pointerenter', describe);
      button.addEventListener('click', describe);
    });

  syncMatrix();
  matrixPicker.addEventListener('change', syncMatrix);
  matrixPicker.hidden = false;
  detail.hidden = false;
}

const evidence = document.querySelector<HTMLDialogElement>(
  '#benchmark-evidence',
);
const viewPicker = evidence?.querySelector<HTMLElement>('#evidence-view');
const filePicker = evidence?.querySelector<HTMLElement>('#evidence-file');
const copyStatus = evidence?.querySelector<HTMLElement>('[data-copy-status]');
if (evidence && viewPicker && filePicker && copyStatus) {
  const panels = evidence.querySelectorAll<HTMLElement>(
    '[data-evidence-panel]',
  );
  const files = evidence.querySelectorAll<HTMLElement>('[data-source-file]');
  let trigger: HTMLButtonElement | undefined;

  const syncView = () => {
    const active = viewPicker.querySelector<HTMLInputElement>('input:checked');
    if (!active) return;
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.evidencePanel !== active.value;
    });
  };

  const syncFile = () => {
    const active = filePicker.querySelector<HTMLInputElement>('input:checked');
    if (!active) return;
    files.forEach((file) => {
      file.hidden = file.dataset.sourceFile !== active.value;
    });
    copyStatus.textContent = '';
  };

  document
    .querySelectorAll<HTMLButtonElement>('[data-open-evidence]')
    .forEach((button) => {
      button.addEventListener('click', () => {
        const option = Array.from(
          viewPicker.querySelectorAll<HTMLInputElement>('input'),
        ).find((radio) => radio.value === button.dataset.openEvidence);
        if (!option) return;
        trigger = button;
        option.checked = true;
        option.dispatchEvent(new Event('change', { bubbles: true }));
        if (!evidence.open) evidence.show();
        else
          evidence.querySelector<HTMLButtonElement>('.close-evidence')?.focus();
      });
    });
  viewPicker.addEventListener('change', syncView);
  filePicker.addEventListener('change', syncFile);
  evidence.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      evidence.close();
    }
  });
  evidence.addEventListener('close', () => {
    copyStatus.textContent = '';
    trigger?.focus({ preventScroll: true });
  });

  evidence
    .querySelectorAll<HTMLButtonElement>('[data-copy-file]')
    .forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(button.dataset.copyFile ?? '');
          copyStatus.textContent = 'File copied.';
        } catch {
          copyStatus.textContent = 'Could not copy. Use the download button.';
        }
      });
    });
  document
    .querySelector<HTMLElement>('[data-evidence-fallback]')
    ?.setAttribute('hidden', '');
  document
    .querySelector<HTMLElement>('[data-evidence-launchers]')
    ?.removeAttribute('hidden');
}

const filters = document.querySelector<HTMLElement>('[data-ledger-filters]');
const model = document.querySelector<HTMLSelectElement>('[data-ledger-model]');
const outcome = document.querySelector<HTMLSelectElement>(
  '[data-ledger-outcome]',
);
const count = document.querySelector<HTMLElement>('[data-ledger-count]');
const records = document.querySelector<HTMLTemplateElement>(
  '[data-ledger-records]',
);
const ledger =
  document.querySelector<HTMLTableSectionElement>('[data-ledger-rows]');
const scrollArea = document.querySelector<HTMLElement>('[data-ledger-scroll]');
const previous =
  document.querySelector<HTMLButtonElement>('[data-ledger-prev]');
const next = document.querySelector<HTMLButtonElement>('[data-ledger-next]');
if (
  filters &&
  model &&
  outcome &&
  count &&
  records &&
  ledger &&
  scrollArea &&
  previous &&
  next
) {
  const rows = Array.from(
    records.content.querySelectorAll<HTMLTableRowElement>('tr'),
  );
  const pageSize = 30;
  let matching = rows;
  let page = 0;

  const renderPage = () => {
    const start = page * pageSize;
    const end = Math.min(start + pageSize, matching.length);
    const pageRows = matching
      .slice(start, end)
      .map((row) => row.cloneNode(true));
    ledger.replaceChildren(...pageRows);
    previous.disabled = page === 0;
    next.disabled = end >= matching.length;
    count.textContent = matching.length
      ? `${start + 1}–${end} of ${matching.length} decisions`
      : 'No matching decisions';
    scrollArea.scrollTop = 0;
  };

  const filter = () => {
    matching = rows.filter(
      (row) =>
        (!model.value || row.dataset.model === model.value) &&
        (!outcome.value || row.dataset.outcome === outcome.value),
    );
    page = 0;
    renderPage();
  };
  filter();
  filters.addEventListener('change', filter);
  previous.addEventListener('click', () => {
    page--;
    renderPage();
  });
  next.addEventListener('click', () => {
    page++;
    renderPage();
  });
}

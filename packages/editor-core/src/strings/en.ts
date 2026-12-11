import type { EditorStrings } from "./types";

export const enStrings: EditorStrings = {
  placeholder: { heading: "Heading", empty: "Press '/' for commands" },
  slash: {
    menuLabel: "Command menu",
    noMatch: "No matching command",
    categories: { basic: "Basic blocks", structure: "Structure & media", math: "Math & diagrams", format: "Formatting & colors", other: "Other" },
    colorGroup: (count) => `Text & background colors (${count})`,
    items: {
      paragraph: { label: "Text", description: "Plain text" },
      heading1: { label: "Heading 1", description: "Large heading" },
      heading2: { label: "Heading 2", description: "Medium heading" },
      heading3: { label: "Heading 3", description: "Small heading" },
      heading4: { label: "Heading 4", description: "Heading level 4" },
      heading5: { label: "Heading 5", description: "Heading level 5" },
      heading6: { label: "Heading 6", description: "Heading level 6" },
      bulletList: { label: "Bulleted list", description: "A list with bullets" },
      orderedList: { label: "Numbered list", description: "An ordered list: 1, 2, 3…" },
      taskList: { label: "To-do list", description: "A list with checkboxes" },
      blockquote: { label: "Quote", description: "A quotation" },
      codeBlock: { label: "Code block", description: "Code with syntax highlighting" },
      table: { label: "Table", description: "Rows and columns (3×3, with a header row)" },
      toggle: { label: "Toggle", description: "A block that folds under its title" },
      horizontalRule: { label: "Divider", description: "A horizontal line" },
      alignLeft: { label: "Align left", description: "Align this paragraph left (Ctrl+Shift+L)" },
      alignCenter: { label: "Align center", description: "Center this paragraph (Ctrl+Shift+E)" },
      alignRight: { label: "Align right", description: "Align this paragraph right (Ctrl+Shift+R)" },
      alignJustify: { label: "Justify", description: "Justify this paragraph (Ctrl+Shift+J)" },
      image: { label: "Image", description: "Attach a photo or screenshot" },
      mathBlock: { label: "Equation", description: "A large LaTeX equation on its own line ($$)" },
      mathInline: { label: "Inline equation", description: "A LaTeX equation inside a sentence ($…$)" },
      footnote: { label: "Footnote", description: "Number a sentence and collect notes at the end" },
      "callout-note": { label: "Callout · Info", description: "Something to note" },
      "callout-tip": { label: "Callout · Tip", description: "Helpful advice" },
      "callout-important": { label: "Callout · Important", description: "Something you must know" },
      "callout-warning": { label: "Callout · Warning", description: "Something that needs care" },
      "callout-caution": { label: "Callout · Caution", description: "Something that may be dangerous" },
    },
  },
  completion: {
    label: "Autocomplete",
    kinds: { keyword: "keyword", literal: "constant", builtin: "built-in", type: "type", word: "in code", diagram: "diagram" },
  },
  callout: {
    changeLabel: (current) => `Change callout type (now: ${current})`,
    changeTitle: "Change type",
    types: { note: "Info", tip: "Tip", important: "Important", warning: "Warning", caution: "Caution" },
    titlePlaceholder: "Title (empty = default title)",
    addTitle: "Add title",
    removeTitle: "Remove title",
    foldNone: "Not collapsible",
    foldOpen: "Collapsible (open)",
    foldClosed: "Collapsible (closed)",
    toggleFold: "Collapse / expand",
  },
  codeBlock: { show: "Show code", hide: "Hide code", copy: "Copy", copied: "Copied", copyFailed: "Copy failed", metaPlaceholder: "Title · highlight lines  e.g. title=\"a.ts\" {2,4}", metaLabel: "Code block info" },
  plot: {
    syntaxError: "Check the plot expressions",
    empty: "Type an expression to see the plot. Example: y = sin(x)",
    dragHint: "Drag to rotate · double-click to reset the view",
    error: ({ code, line, name }) => {
      const where = line > 0 ? `Line ${line}: ` : "";
      switch (code) {
        case "empty_plot":
          return "Nothing to plot. Example: y = sin(x)";
        case "empty":
          return `${where}the expression is empty`;
        case "unknown_name":
          return `${where}unknown name '${name ?? ""}' (variables: x, y, t · functions: sin, cos, sqrt …)`;
        case "bad_args":
          return `${where}wrong number of arguments for ${name ?? "the function"}`;
        case "unbalanced":
          return `${where}unbalanced parentheses`;
        case "bad_range":
          return `${where}a range looks like 'a..b' with a < b (e.g. x: -2pi..2pi)`;
        case "bad_option":
          return `${where}unknown setting${name ? ` (${name})` : ""}. Use title, x, y, z, grid or aspect`;
        case "bad_line":
          return `${where}couldn't read this line. Example: (cos(t), sin(t)), t = 0..2pi`;
        case "mixed_dims":
          return "Can't mix 2D and 3D expressions in one plot (an expression using y is a 3D surface)";
        case "too_many":
          return "Too many lines (up to 8 curves in 2D, 3 surfaces in 3D, 40 lines)";
        case "too_long":
          return `${where}the expression is too long`;
        case "too_deep":
          return `${where}parentheses are nested too deeply`;
        default:
          return `${where}couldn't understand the expression`;
      }
    },
  },
  extras: {
    toc: { title: "Contents", empty: "No headings", jump: "Jump to this heading" },
    bibliography: { title: "References", empty: "No citations yet" },
    comment: { placeholder: "Comment (hidden from readers)", label: "Comment", edit: "Edit comment" },
    citation: { placeholder: "@citekey (separate several with ;)", invalid: "A citation key starting with @ is required", open: "Open source", edit: "Edit citation" },
    definition: { termPlaceholder: "Term", detailPlaceholder: "Definition" },
    emojiMenu: { label: "Emoji suggestions", recent: "Recently used", suggested: "Suggested" },
    items: {
      toc: { label: "Table of contents", description: "Built from the headings" },
      definitionList: { label: "Definition list", description: "Terms and definitions (`: definition` under a term)" },
      comment: { label: "Comment", description: "A note hidden from readers (%%…%%)" },
      citation: { label: "Citation", description: "Cite a reference ([@citekey])" },
      bibliography: { label: "References", description: "List of cited works ([bibliography])" },
      highlight: { label: "Highlight", description: "Marker (Ctrl+Shift+H, ==text==)" },
      superscript: { label: "Superscript", description: "Raise text like x² (Ctrl+., ^text^)" },
      subscript: { label: "Subscript", description: "Lower text like H₂O (Ctrl+,)" },
      insert: { label: "Inserted text", description: "Mark added text (++text++)" },
      kbd: { label: "Keyboard key", description: "Show a key like Ctrl (<kbd>)" },
      abbr: { label: "Abbreviation", description: "A word that explains itself on hover" },
      "color-reset": { label: "Clear colors", description: "Remove text and background colors" },
      "color-red": { label: "Text color · Red", description: "Make the text red" },
      "color-orange": { label: "Text color · Orange", description: "Make the text orange" },
      "color-yellow": { label: "Text color · Yellow", description: "Make the text yellow" },
      "color-green": { label: "Text color · Green", description: "Make the text green" },
      "color-blue": { label: "Text color · Blue", description: "Make the text blue" },
      "color-purple": { label: "Text color · Purple", description: "Make the text purple" },
      "color-pink": { label: "Text color · Pink", description: "Make the text pink" },
      "color-gray": { label: "Text color · Gray", description: "Make the text gray" },
      "bg-red": { label: "Background · Red", description: "Make the background red" },
      "bg-orange": { label: "Background · Orange", description: "Make the background orange" },
      "bg-yellow": { label: "Background · Yellow", description: "Make the background yellow" },
      "bg-green": { label: "Background · Green", description: "Make the background green" },
      "bg-blue": { label: "Background · Blue", description: "Make the background blue" },
      "bg-purple": { label: "Background · Purple", description: "Make the background purple" },
      "bg-pink": { label: "Background · Pink", description: "Make the background pink" },
      "bg-gray": { label: "Background · Gray", description: "Make the background gray" },
    },
  },
  embed: {
    slashLabel: "Embed",
    slashDescription: "Paste a link to embed a video or post",
    placeholder: "Paste a link and press Enter (YouTube, X, Instagram, Pinterest, SoundCloud …)",
    invalid: "This link is not supported",
    edit: "Change link",
    open: "Open original",
    frameTitle: (provider) => `${provider} embed`,
  },
  reference: {
    loading: "Loading…",
    missing: "This item was deleted or cannot be found",
    unresolved: "Could not load",
    unknownKind: (kind) => `Unknown reference (${kind})`,
    openLabel: (title) => `Open ${title}`,
  },
  raw: { blockLabel: "Source (syntax the editor does not know)", sourceLabel: "Edit source", inlineTitle: "Double-click to edit the source" },
  languagePicker: {
    title: "Choose language",
    plainText: "Plain text",
    searchPlaceholder: "Search languages (name or alias: rust, ts, py …)",
    searchLabel: "Search languages",
    empty: "No matching language",
    listLabel: "Languages",
    matches: (count) => `${count} matching`,
    total: (count) => `${count} languages`,
  },
  mermaid: {
    syntaxError: "Check the diagram syntax",
    enlargeTitle: "Click to enlarge",
    enlargeLabel: "Enlarge diagram",
    emptyError: "Couldn't draw the diagram",
    empty: "Type some code to see the diagram.",
    loading: "Loading diagram…",
    viewer: {
      fitShort: "Fit",
      label: "Enlarge diagram",
      hint: "Drag to pan · wheel to zoom · double-click to fit/actual size · Esc to close",
      zoomOut: "Zoom out",
      zoomIn: "Zoom in",
      fit: "Fit to window",
      actualSize: "Actual size",
      close: "Close",
      diagram: "Diagram",
    },
  },
  footnote: {
    heading: "Footnotes",
    empty: "(empty)",
    refEmptyTitle: "Footnote (empty)",
    editorLabel: (number) => `Footnote ${number}`,
    editorPlaceholder: "Footnote text",
    editorHint: "Enter to save · Shift+Enter for a new line · Esc to cancel",
    delete: "Delete",
  },
  image: {
    alt: "Image",
    captionPlaceholder: "Add a caption",
    loading: "Loading image…",
    failed: "Couldn't load the image",
    toolbarLabel: "Image alignment and size",
    align: {
      left: { label: "Left", title: "Align left (Ctrl+Shift+L)" },
      center: { label: "Center", title: "Align center (Ctrl+Shift+E)" },
      right: { label: "Right", title: "Align right (Ctrl+Shift+R)" },
    },
    widthFull: "Fill the column width (small images are stretched)",
    widthPercent: (percent) => `${percent}% of the column width`,
    originalSize: "Original size (fits the column if larger)",
    originalShort: "Original",
    resizeLeft: "Resize from the left corner",
    resizeRight: "Resize from the right corner",
    rejected: (fileName, reason) => `"${fileName}": ${reason}`,
    fallbackName: "image",
    unsupportedType: "Only PNG, JPEG, GIF and WebP images can be attached.",
    emptyFile: "An empty file can't be attached.",
    tooLarge: (megabytes) => `Images can be up to ${megabytes} MB.`,
  },
  math: {
    latexCompletionLabel: "LaTeX command completion",
    latexCompletionHint: "↑↓ move · Enter/Tab select · Esc close",
    latexInsertedTitle: "Text inserted when chosen (▮ is the cursor)",
    blockLabel: "Block equation",
    inlineLabel: "Inline equation",
    blockTitle: "Block equation (LaTeX)",
    inlineTitle: "Inline equation (LaTeX)",
    preview: "Preview",
    saveHintBlock: "Ctrl+Enter to save · Esc to cancel",
    saveHintInline: "Enter to save · Shift+Enter for a new line · Esc to cancel",
    completionHint: "command completion (Ctrl+Space)",
    placeholder: "Enter an equation",
    libraryError: "Couldn't load the equation library",
    delete: "Delete",
  },
  selection: {
    toolbar: "Formatting",
    marks: { bold: "Bold", italic: "Italic", strike: "Strikethrough", underline: "Underline", code: "Code", highlight: "Highlight", superscript: "Superscript", subscript: "Subscript", insert: "Inserted" },
    textColor: "Text color",
    backgroundColor: "Background color",
    clearColor: "Clear color",
    colors: { red: "Red", orange: "Orange", yellow: "Yellow", green: "Green", blue: "Blue", purple: "Purple", pink: "Pink", gray: "Gray" },
    abbr: "Abbreviation",
    abbrPlaceholder: "Meaning (e.g. Hyper Text Markup Language)",
    link: "Link",
    linkPlaceholder: "Address (empty = remove link)",
    apply: "Apply",
    remove: "Remove",
    clearFormatting: "Clear formatting",
    openLink: "Open link",
    linkInvalid: "Not a valid address (e.g. https://example.com)",
  },
  fixed: { toolbar: "Formatting bar", undo: "Undo", redo: "Redo", blockType: "Block type", insert: "Insert", insertMenu: "Block to insert", filterLabel: "Find an item to insert", filterPlaceholder: "Search…", noMatch: "No matching item", align: "Align" },
  table: {
    toolbar: "Edit table",
    actions: {
      addRowBefore: { label: "↑ Row", title: "Add a row above" },
      addRowAfter: { label: "↓ Row", title: "Add a row below" },
      addColumnBefore: { label: "← Column", title: "Add a column to the left" },
      addColumnAfter: { label: "→ Column", title: "Add a column to the right" },
      deleteRow: { label: "Delete row", title: "Delete this row" },
      deleteColumn: { label: "Delete column", title: "Delete this column" },
      mergeCells: { label: "Merge cells", title: "Merge the selected cells (drag across cells to select)" },
      splitCell: { label: "Split cell", title: "Split a merged cell" },
      toggleHeaderRow: { label: "Header row", title: "Turn the top row into a header, or back" },
      deleteTable: { label: "Delete table", title: "Delete the whole table" },
      alignColumnLeft: { label: "⇤", title: "Align this column left" },
      alignColumnCenter: { label: "↔", title: "Center this column" },
      alignColumnRight: { label: "⇥", title: "Align this column right" },
      caption: { label: "Caption", title: "Add a caption below the table" },
    },
    captionPlaceholder: "Add a caption…",
    groups: { rows: "Rows", columns: "Columns", cells: "Cells", align: "Column alignment", table: "Table" },
    confirmDelete: "Delete table?",
  },
  blockHandle: { label: "Drag to move block (click to select it; Alt+Shift+↑/↓ also moves)" },
  toggle: { expandLabel: "Expand toggle", collapseLabel: "Collapse toggle", expandTitle: "Expand", collapseTitle: "Collapse" },
};

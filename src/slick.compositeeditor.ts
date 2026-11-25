import type { Column, CompositeEditorOption, Editor, EditorArguments, EditorConstructor, HtmlElementPosition, SlickDataProvider } from './models/index.js';
import { SlickDictDataProvider as SlickDictDataProvider_, Utils as Utils_ } from './slick.core.js';

// for (iife) load Slick methods from global Slick object, or use imports for (esm)
const Utils = IIFE_ONLY ? Slick.Utils : Utils_;
const SlickDictDataProvider = IIFE_ONLY ? Slick.DictProvider : SlickDictDataProvider_;

/**
 * Create a prototype-free dynamic map while retaining the historical
 * `map.hasOwnProperty(key)` compatibility used by some composite-editor consumers.
 */
function createSafeDynamicMap<T extends Record<string, any>>(initialValues?: T): T {
  const target = Object.create(null) as Record<string, any>;
  Object.keys(initialValues ?? {}).forEach((key) => {
    target[key] = initialValues![key];
  });

  return new Proxy(target, {
    get(map, property, receiver) {
      if (property === 'hasOwnProperty' && !Object.prototype.hasOwnProperty.call(map, property)) {
        return Object.prototype.hasOwnProperty.bind(map);
      }
      return Reflect.get(map, property, receiver);
    }
  }) as T;
}

/**
 * A composite SlickGrid editor factory.
 * Generates an editor that is composed of multiple editors for given columns.
 * Individual editors are provided given containers instead of the original cell.
 * Validation will be performed on all editors individually and the results will be aggregated into one
 * validation result.
 *
 *
 * The returned editor will have its prototype set to CompositeEditor, so you can use the "instanceof" check.
 *
 * NOTE:  This doesn't work for detached editors since they will be created and positioned relative to the
 *        active cell and not the provided container.
 *
 * @namespace Slick
 * @class CompositeEditor
 * @constructor
 * @param columns {Array} Column definitions from which editors will be pulled.
 * @param containers {Array} Container HTMLElements in which editors will be placed.
 * @param options {Object} Options hash:
 *  validationFailedMsg     -   A generic failed validation message set on the aggregated validation resuls.
 *  validationMsgPrefix     -   Add an optional prefix to each validation message (only the ones shown in the modal form, not the ones in the "errors")
 *  modalType               -   Defaults to "edit", modal type can 1 of these 3: (create, edit, mass, mass-selection)
 *  hide                    -   A function to be called when the grid asks the editor to hide itself.
 *  show                    -   A function to be called when the grid asks the editor to show itself.
 *  position                -   A function to be called when the grid asks the editor to reposition itself.
 *  destroy                 -   A function to be called when the editor is destroyed.
 */
export function SlickCompositeEditor(columns: Column[], containers: Array<HTMLDivElement>, options: CompositeEditorOption) {
  const defaultOptions = {
    modalType: 'edit', // available type (create, edit, mass)
    validationFailedMsg: 'Some of the fields have failed validation',
    validationMsgPrefix: null,
    show: null,
    hide: null,
    position: null,
    destroy: null,
    formValues: createSafeDynamicMap(),
    editors: Object.create(null)
  };

  const noop = function () { };

  let firstInvalidEditor: Editor | null = null;

  options = Utils.extend({}, defaultOptions, options);
  options.formValues = createSafeDynamicMap(options.formValues);

  function getContainerBox(i: number) {
    const c = containers[i];
    const offset = Utils.offset(c);
    const w = Utils.width(c);
    const h = Utils.height(c);

    return {
      top: (offset?.top ?? 0),
      left: (offset?.left ?? 0),
      bottom: (offset?.top ?? 0) + (h || 0),
      right: (offset?.left ?? 0) + (w || 0),
      width: w,
      height: h,
      visible: true
    };
  }

  function editor(args: any[]) {
    // @ts-ignore
    const context: any = this;
    let editors: Array<Editor & { args: EditorArguments }> = [];
    // whether each editor is called in the DataProvider convention (`loadValue()` / `applyValue(state)`)
    let editorUsesDP: boolean[] = [];
    // each editor's own args object (function editors keep it in a closure rather than on `this.args`)
    let editorArgs: EditorArguments[] = [];
    const gridArgs = args as unknown as EditorArguments;

    function usesDataProvider(column: Column) {
      const grid = gridArgs.grid;
      return typeof grid?.editorUsesDataProvider === 'function'
        ? grid.editorUsesDataProvider(column.editor, column)
        : (column.editor as EditorConstructor).usesDataProvider === true;
    }

    /**
     * Points a DataProvider-convention editor at the row being edited: the grid's provider and row when the composite
     * itself is called in the DataProvider convention, or a `DictProvider` over `item` when it is called with an item.
     */
    function pointAt(target: EditorArguments, item: any) {
      if (item !== undefined) {
        target.dataProvider = new SlickDictDataProvider(item, undefined, { dictRow: gridArgs.rowIndex ?? 0 });
      } else {
        target.dataProvider = gridArgs.dataProvider ?? gridArgs.grid?.getDataProvider();
      }
      target.rowIndex = gridArgs.rowIndex ?? 0;
    }

    /** The row item for item-convention editors when the composite is called in the DataProvider convention; undefined for a row that is not loaded. */
    function rowItem(): any {
      const dataProvider: SlickDataProvider | undefined = gridArgs.dataProvider ?? gridArgs.grid?.getDataProvider();
      const row = gridArgs.rowIndex ?? 0;
      return dataProvider?.rowIsLoaded(row) ? dataProvider.rowData(row) : undefined;
    }

    function init() {
      let newArgs: any = {};
      let idx = 0;
      while (idx < columns.length) {
        if (columns[idx].editor) {
          const column = columns[idx];
          newArgs = Utils.extend(false, {}, args);
          newArgs.container = containers[idx];
          newArgs.column = column;
          newArgs.position = getContainerBox(idx);
          newArgs.commitChanges = noop;
          newArgs.cancelChanges = noop;
          newArgs.compositeEditorOptions = options;
          newArgs.formValues = createSafeDynamicMap();

          const currentEditor = new (column.editor as any)(newArgs) as Editor & { args: EditorArguments };
          options.editors[column.id] = currentEditor; // add every Editor instance refs
          editors.push(currentEditor);
          editorUsesDP.push(usesDataProvider(column));
          editorArgs.push(newArgs);
        }
        idx++;
      }

      // focus on first input
      window.setTimeout(() => {
        if (Array.isArray(editors) && editors.length > 0 && typeof editors[0].focus === 'function') {
          editors[0].focus();
        }
      }, 0);
    }

    context.destroy = () => {
      let idx = 0;
      while (idx < editors.length) {
        editors[idx].destroy();
        idx++;
      }

      options.destroy?.();
      editors = [];
      editorUsesDP = [];
      editorArgs = [];
    };


    context.focus = () => {
      // if validation has failed, set the focus to the first invalid editor
      (firstInvalidEditor || editors[0]).focus();
    };

    context.isValueChanged = () => {
      let idx = 0;
      while (idx < editors.length) {
        if (editors[idx].isValueChanged()) {
          return true;
        }
        idx++;
      }
      return false;
    };

    context.serializeValue = () => {
      const serializedValue: any[] = [];
      let idx = 0;
      while (idx < editors.length) {
        serializedValue[idx] = editors[idx].serializeValue();
        idx++;
      }
      return serializedValue;
    };

    // called as applyValue(item, state) in the item convention, or applyValue(state) in the DataProvider convention
    context.applyValue = (...values: any[]) => {
      const item = values.length > 1 ? values[0] : undefined;
      const state = values.length > 1 ? values[1] : values[0];
      const target = values.length > 1 ? item : rowItem();
      let idx = 0;
      while (idx < editors.length) {
        if (editorUsesDP[idx]) {
          pointAt(editorArgs[idx], item);
          editors[idx].applyValue(state[idx]);
        } else {
          editors[idx].applyValue(target, state[idx]);
        }
        idx++;
      }
    };

    // called as loadValue(item) in the item convention, or loadValue() in the DataProvider convention
    context.loadValue = (item?: any) => {
      const target = item !== undefined ? item : rowItem();
      let idx = 0;

      while (idx < editors.length) {
        if (editorUsesDP[idx]) {
          pointAt(editorArgs[idx], item);
          editors[idx].loadValue();
        } else if (target !== undefined) {
          editors[idx].loadValue(target);
        }
        idx++;
      }
    };

    context.validate = (target: HTMLElement | null) => {
      let validationResults;
      const errors: any[] = [];
      let targetElm = target ? target : null;

      firstInvalidEditor = null;

      let idx = 0;
      while (idx < editors.length) {
        const columnDef = editors[idx].args?.column ?? {};
        if (columnDef) {
          let validationElm = document.querySelector(`.item-details-validation.editor-${columnDef.id}`);
          let labelElm = document.querySelector(`.item-details-label.editor-${columnDef.id}`);
          let editorElm = document.querySelector(`[data-editorid=${columnDef.id}]`);
          const validationMsgPrefix = options?.validationMsgPrefix || '';

          if (!targetElm || Utils.contains(editorElm as HTMLElement, targetElm)) {
            validationResults = editors[idx].validate();

            if (!validationResults.valid) {
              firstInvalidEditor = editors[idx];
              errors.push({
                index: idx,
                editor: editors[idx],
                container: containers[idx],
                msg: validationResults.msg
              });

              if (validationElm) {
                validationElm.textContent = validationMsgPrefix + validationResults.msg;
                labelElm?.classList.add('invalid');
                editorElm?.classList.add('invalid');
              }
            } else if (validationElm) {
              validationElm.textContent = '';
              editorElm?.classList.remove('invalid');
              labelElm?.classList.remove('invalid');
            }
          }
          validationElm = null;
          labelElm = null;
          editorElm = null;
        }
        idx++;
      }
      targetElm = null;

      if (errors.length) {
        return {
          valid: false,
          msg: options.validationFailedMsg,
          errors
        };
      }

      return {
        valid: true,
        msg: ''
      };
    };

    context.hide = () => {
      let idx = 0;
      while (idx < editors.length) {
        editors[idx]?.hide?.();
        idx++;
      }
      options?.hide?.();
    };

    context.show = () => {
      let idx = 0;
      while (idx < editors.length) {
        editors[idx]?.show?.();
        idx++;
      }
      options?.show?.();
    };

    context.position = (box: HtmlElementPosition) => {
      options?.position?.(box);
    };

    init();
  }

  // so we can do "editor instanceof Slick.CompositeEditor
  // @ts-ignore
  editor.prototype = this;
  // the grid calls the composite in the DataProvider convention; it calls each of its editors in that editor's own convention
  (editor as unknown as EditorConstructor).usesDataProvider = true;
  return editor;
}

// extend Slick namespace on window object when building as iife
/* v8 ignore next -- IIFE_ONLY is compiled as false in the unit-test build. */
if (IIFE_ONLY && window.Slick) {
  Utils.extend(Slick, {
    CompositeEditor: SlickCompositeEditor
  });
}

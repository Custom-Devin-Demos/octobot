import 'jquery';

declare global {
  interface JQuery {
    modal(action: 'show' | 'hide' | 'toggle' | 'dispose'): JQuery;
  }
}

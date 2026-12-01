import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import App from './App.jsx';

const mount = () => renderToStaticMarkup(createElement(App));

describe('incident dashboard demo acceptance', () => {
  it('shows historical safety disclosure, dated incident, and source links', () => {
    const html = mount();
    expect(html).toContain('Budhi Gandaki');
    expect(html).toContain('HISTORICAL');
    expect(html).toContain('not a live warning');
    expect(html).toContain('np.usembassy.gov/natural-disaster-alert');
    expect(html).toContain('reuters.com/business/environment/nepal-urges-villagers');
  });
  it('renders demo priorities, map container, and accessible upload input', () => {
    const html = mount();
    expect(html).toContain('Response queue');
    expect(html).toContain('Chumnubri');
    expect(html).toContain('Budhi Gandaki');
    expect(html).toContain('incident-image');
    expect(html).toContain('NO ROUTE VALIDATION');
  });
  it('explains image is not event verified and the key is held temporarily', () => {
    const html = mount();
    expect(html).toContain('Gemini API key');
    expect(html).toContain('held in memory only');
    expect(html).toContain('Not an event-verified image');
  });
});

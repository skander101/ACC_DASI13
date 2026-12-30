import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { Conference } from '../models/conference';
import { Conferencelist } from './conferencelist';

const mockConferences: Conference[] = [
  {
    id: 1,
    titre: 'Angular Workshop',
    description: 'Découvrez les nouveautés d Angular et développez vos compétences.',
    date: new Date('2026-10-15'),
    lieu: 'Tunis',
    prix: 50,
    image: 'Images/1.jpeg',
    nbPlaces: 30,
    category: 'Technologie',
    nbLikes: 0,
  },
  {
    id: 2,
    titre: 'Music Festival 2026',
    description: 'Un festival musical avec plusieurs artistes et groupes.',
    date: new Date('2026-10-22'),
    lieu: 'Sousse',
    prix: 80,
    image: 'Images/2.jpeg',
    nbPlaces: 500,
    category: 'Musique',
    nbLikes: 12,
  },
  {
    id: 4,
    titre: 'Startup Meetup',
    description: 'Une rencontre entre entrepreneurs, étudiants et professionnels.',
    date: new Date('2026-11-05'),
    lieu: 'Tunis',
    prix: 30,
    image: 'Images/4.jpeg',
    nbPlaces: 0,
    category: 'Business',
    nbLikes: 0,
  },
];

function clickCardButton(root: HTMLElement, cardIndex: number, label: string): void {
  const card = root.querySelectorAll('.conference-card')[cardIndex];
  const button = Array.from(card.querySelectorAll('button')).find(
    (btn) => btn.textContent?.trim() === label,
  );
  expect(button).toBeTruthy();
  button!.click();
}

function fillField(root: HTMLElement, id: string, value: string): void {
  const input = root.querySelector(`#${id}`) as HTMLInputElement | HTMLTextAreaElement;
  expect(input).toBeTruthy();
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function submitForm(root: HTMLElement): void {
  const form = root.querySelector('form') as HTMLFormElement;
  expect(form).toBeTruthy();
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

function fillConferenceForm(
  root: HTMLElement,
  values: Record<string, string> = {
    conferenceTitre: 'Nouvelle conférence',
    conferenceDescription: 'Une nouvelle conférence.',
    conferenceDate: '2026-12-01',
    conferenceLieu: 'Sfax',
    conferencePrix: '25',
    conferenceNbPlaces: '40',
    conferenceCategory: 'Technologie',
  },
): void {
  for (const [id, value] of Object.entries(values)) {
    fillField(root, id, value);
  }
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('Conferencelist', () => {
  let component: Conferencelist;
  let fixture: ComponentFixture<Conferencelist>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Conferencelist],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(Conferencelist);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    httpTesting.expectOne('http://localhost:3000/conferences').flush(mockConferences);
    await settle(fixture);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders conference cards in the DOM after the GET is flushed', async () => {
    const freshFixture = TestBed.createComponent(Conferencelist);
    const root = freshFixture.nativeElement as HTMLElement;
    freshFixture.detectChanges();

    expect(root.querySelectorAll('.conference-card').length).toBe(0);
    expect(root.textContent).toContain('Aucune conférence trouvée.');

    httpTesting.expectOne('http://localhost:3000/conferences').flush(mockConferences);
    await settle(freshFixture);

    expect(root.querySelectorAll('.conference-card').length).toBe(mockConferences.length);
    expect(root.textContent).toContain('ANGULAR WORKSHOP');
  });

  it('emits a conference when add to favs is clicked', () => {
    const conf = component.confList()[0];
    let emittedId = 0;

    component.favoriteAdded.subscribe((item) => (emittedId = item.id));
    component.addToFavorites(conf);

    expect(emittedId).toBe(conf.id);
  });

  it('filters conferences with the ngModel search term', () => {
    component.searchTerm = 'tunis';

    expect(component.filteredConferences.length).toBe(2);
  });

  it('adds a conference through POST and updates the list on the response', async () => {
    const root = fixture.nativeElement as HTMLElement;

    fillConferenceForm(root);
    await settle(fixture);
    submitForm(root);
    await settle(fixture);

    const req = httpTesting.expectOne('http://localhost:3000/conferences');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.id).toBeUndefined();
    expect(req.request.body.nbLikes).toBe(0);
    expect(req.request.body.image).toBe('Images/1.jpeg');
    expect(req.request.body.date).toBe('2026-12-01');
    expect(req.request.body.titre).toBe('Nouvelle conférence');

    req.flush({ ...req.request.body, id: 5 });
    await settle(fixture);

    expect(component.confList().length).toBe(mockConferences.length + 1);
    expect(root.querySelectorAll('.conference-card').length).toBe(mockConferences.length + 1);
    expect(root.textContent).toContain('NOUVELLE CONFÉRENCE');
    expect(component.formModel.titre).toBe('');
  });

  it('pre-fills a copy in yyyy-MM-dd and sends PUT while keeping nbLikes', async () => {
    const root = fixture.nativeElement as HTMLElement;
    let updated: Conference | undefined;
    component.conferenceUpdated.subscribe((conf) => (updated = conf));

    clickCardButton(root, 1, 'Modifier');
    await settle(fixture);

    expect(component.editingId()).toBe(2);
    expect(component.formModel.titre).toBe('Music Festival 2026');
    expect(component.formModel.date).toBe('2026-10-22');
    expect(component.formModel.nbLikes).toBe(12);
    expect((root.querySelector('#conferenceTitre') as HTMLInputElement).value).toBe(
      'Music Festival 2026',
    );

    fillField(root, 'conferenceTitre', 'Music Festival 2027');
    await settle(fixture);
    submitForm(root);
    await settle(fixture);

    const req = httpTesting.expectOne('http://localhost:3000/conferences/2');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.titre).toBe('Music Festival 2027');
    expect(req.request.body.nbLikes).toBe(12);
    expect(req.request.body.date).toBe('2026-10-22');

    const response: Conference = { ...mockConferences[1], titre: 'Music Festival 2027' };
    req.flush(response);
    await settle(fixture);

    expect(component.confList()[1].titre).toBe('Music Festival 2027');
    expect(updated?.titre).toBe('Music Festival 2027');
    expect(root.textContent).toContain('MUSIC FESTIVAL 2027');
    expect(component.editingId()).toBeNull();
  });

  it('resets the form when Annuler is clicked', async () => {
    const root = fixture.nativeElement as HTMLElement;

    clickCardButton(root, 0, 'Modifier');
    await settle(fixture);
    expect(component.editingId()).toBe(1);

    const cancelButton = Array.from(root.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Annuler',
    );
    cancelButton!.click();
    await settle(fixture);

    expect(component.editingId()).toBeNull();
    expect(component.formModel.titre).toBe('');
    expect(component.formModel.image).toBe('Images/1.jpeg');
    expect(component.formModel.date).toBe('');
    expect((root.querySelector('#conferenceTitre') as HTMLInputElement).value).toBe('');
  });

  it('deletes a conference after confirmation and removes it from the list', async () => {
    const root = fixture.nativeElement as HTMLElement;
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    let deletedId = 0;
    component.conferenceDeleted.subscribe((id) => (deletedId = id));

    clickCardButton(root, 0, 'Supprimer');
    await settle(fixture);

    expect(confirmSpy).toHaveBeenCalled();
    const req = httpTesting.expectOne('http://localhost:3000/conferences/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
    await settle(fixture);

    expect(deletedId).toBe(1);
    expect(component.confList().length).toBe(mockConferences.length - 1);
    expect(root.querySelectorAll('.conference-card').length).toBe(mockConferences.length - 1);
    expect(root.textContent).not.toContain('ANGULAR WORKSHOP');
  });

  it('does not send a DELETE request when confirmation is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    clickCardButton(fixture.nativeElement as HTMLElement, 0, 'Supprimer');
    await settle(fixture);

    httpTesting.expectNone('http://localhost:3000/conferences/1');
    expect(component.confList().length).toBe(mockConferences.length);
  });

  it('shows a Bootstrap alert when the initial load fails', async () => {
    const freshFixture = TestBed.createComponent(Conferencelist);
    const root = freshFixture.nativeElement as HTMLElement;
    freshFixture.detectChanges();

    httpTesting
      .expectOne('http://localhost:3000/conferences')
      .flush('Server error', { status: 500, statusText: 'Server Error' });
    await settle(freshFixture);

    const alert = root.querySelector('.alert.alert-danger');
    expect(alert).toBeTruthy();
    expect(alert?.textContent).toContain('Impossible de charger les conférences.');
  });

  it('shows a Bootstrap alert when a POST fails', async () => {
    const root = fixture.nativeElement as HTMLElement;

    fillConferenceForm(root, {
      conferenceTitre: 'Conférence en échec',
      conferenceDescription: 'Description',
      conferenceDate: '2026-12-01',
      conferenceLieu: 'Tunis',
      conferencePrix: '10',
      conferenceNbPlaces: '10',
      conferenceCategory: 'Technologie',
    });
    await settle(fixture);
    submitForm(root);
    await settle(fixture);

    httpTesting
      .expectOne('http://localhost:3000/conferences')
      .flush('Server error', { status: 500, statusText: 'Server Error' });
    await settle(fixture);

    const alert = root.querySelector('.alert.alert-danger');
    expect(alert).toBeTruthy();
    expect(alert?.textContent).toContain("Impossible d'ajouter la conférence.");
    expect(component.confList().length).toBe(mockConferences.length);
  });
});

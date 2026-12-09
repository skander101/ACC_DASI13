import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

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
    await fixture.whenStable();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits a conference when add to favs is clicked', () => {
    const conf = component.confList[0];
    let emittedId = 0;

    component.favoriteAdded.subscribe(item => (emittedId = item.id));
    component.addToFavorites(conf);

    expect(emittedId).toBe(conf.id);
  });

  it('filters conferences with the ngModel search term', () => {
    component.searchTerm = 'tunis';

    expect(component.filteredConferences.length).toBe(2);
  });
});

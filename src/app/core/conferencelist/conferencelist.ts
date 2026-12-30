import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  input,
  OnInit,
  Output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, NgForm } from '@angular/forms';
import { Conference } from '../models/conference';
import { ConferenceService } from '../services/conference.service';

type ConferenceForm = Omit<Conference, 'id' | 'date'> & { date: string };

@Component({
  selector: 'app-conferencelist',
  imports: [CommonModule, FormsModule],
  templateUrl: './conferencelist.html',
  styleUrl: './conferencelist.css',
})
export class Conferencelist implements OnInit {
  private readonly conferenceService = inject(ConferenceService);
  private readonly destroyRef = inject(DestroyRef);

  title: string = 'Liste des Conferences';
  searchTerm = '';
  favorites = input<Conference[]>([]);
  @Output() favoriteAdded = new EventEmitter<Conference>();
  @Output() conferenceUpdated = new EventEmitter<Conference>();
  @Output() conferenceDeleted = new EventEmitter<number>();

  confList = signal<Conference[]>([]);
  errorMessage = signal<string | null>(null);
  editingId = signal<number | null>(null);
  formModel: ConferenceForm = this.createEmptyForm();

  ngOnInit(): void {
    this.loadConferences();
  }

  createEmptyForm(): ConferenceForm {
    return {
      titre: '',
      description: '',
      date: '',
      lieu: '',
      prix: 0,
      image: 'Images/1.jpeg',
      nbPlaces: 0,
      category: '',
      nbLikes: 0,
    };
  }

  loadConferences(): void {
    this.conferenceService
      .getAllConferences()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (conferences) => {
          this.confList.set(conferences);
          this.errorMessage.set(null);
        },
        error: () => this.errorMessage.set('Impossible de charger les conférences.'),
      });
  }

  submitConference(form: NgForm): void {
    if (form.invalid) {
      return;
    }

    const payload = this.formModel as unknown as Conference;

    if (this.editingId() !== null) {
      this.updateConference(this.editingId()!, payload);
    } else {
      this.addConference(payload);
    }
  }

  addConference(c: Conference): void {
    const payload: Conference = {
      ...c,
      image: c.image || 'Images/1.jpeg',
      nbLikes: 0,
    };

    this.conferenceService
      .addConference(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.confList.update((list) => [...list, created]);
          this.errorMessage.set(null);
          this.resetForm();
        },
        error: () => this.errorMessage.set("Impossible d'ajouter la conférence."),
      });
  }

  editConference(conf: Conference): void {
    this.editingId.set(conf.id);
    this.formModel = {
      ...conf,
      date: this.toDateInput(conf.date),
      lieu: String(conf.lieu),
      image: conf.image || 'Images/1.jpeg',
    };
  }

  updateConference(id: number, c: Conference): void {
    this.conferenceService
      .updateConference(id, c)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.confList.update((list) => list.map((item) => (item.id === id ? updated : item)));
          this.conferenceUpdated.emit(updated);
          this.errorMessage.set(null);
          this.resetForm();
        },
        error: () => this.errorMessage.set('Impossible de modifier la conférence.'),
      });
  }

  deleteConference(conf: Conference): void {
    if (!confirm(`Supprimer la conférence « ${conf.titre} » ?`)) {
      return;
    }

    this.conferenceService
      .deleteConference(conf.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.confList.update((list) => list.filter((item) => item.id !== conf.id));
          this.conferenceDeleted.emit(conf.id);
          this.errorMessage.set(null);
          if (this.editingId() === conf.id) {
            this.resetForm();
          }
        },
        error: () => this.errorMessage.set('Impossible de supprimer la conférence.'),
      });
  }

  resetForm(): void {
    this.editingId.set(null);
    this.formModel = this.createEmptyForm();
  }

  dismissError(): void {
    this.errorMessage.set(null);
  }

  isFavorite(id: number): boolean {
    return this.favorites().some((conf) => conf.id === id);
  }

  addToFavorites(conf: Conference): void {
    this.favoriteAdded.emit(conf);
  }

  get filteredConferences(): Conference[] {
    const term = this.searchTerm.trim().toLowerCase();
    const list = this.confList();

    if (!term) {
      return list;
    }

    return list.filter(
      (conf) =>
        conf.titre.toLowerCase().includes(term) ||
        conf.category.toLowerCase().includes(term) ||
        String(conf.lieu).toLowerCase().includes(term),
    );
  }

  private toDateInput(value: Date | string): string {
    if (!value) {
      return '';
    }

    if (typeof value === 'string') {
      return value.slice(0, 10);
    }

    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

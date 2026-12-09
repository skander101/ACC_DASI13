import { CommonModule } from '@angular/common';
import { Component, DestroyRef, EventEmitter, inject, input, OnInit, Output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Conference } from '../models/conference';
import { ConferenceService } from '../services/conference.service';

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
  confList: Conference[] = [];

  ngOnInit(): void {
    this.loadConferences();
  }

  loadConferences(): void {
    this.conferenceService
      .getAllConferences()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((conferences) => {
        this.confList = conferences;
      });
  }

  isFavorite(id: number): boolean {
    return this.favorites().some(conf => conf.id === id);
  }

  addToFavorites(conf: Conference): void {
    this.favoriteAdded.emit(conf);
  }

  get filteredConferences(): Conference[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.confList;
    }

    return this.confList.filter(conf =>
      conf.titre.toLowerCase().includes(term) ||
      conf.category.toLowerCase().includes(term) ||
      String(conf.lieu).toLowerCase().includes(term),
    );
  }
}
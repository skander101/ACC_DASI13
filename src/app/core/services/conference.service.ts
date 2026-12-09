import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Conference } from '../models/conference';

@Injectable({
  providedIn: 'root',
})
export class ConferenceService {
  private readonly apiUrl = 'http://localhost:3000/conferences';
  private readonly http = inject(HttpClient);

  getAllConferences(): Observable<Conference[]> {
    return this.http.get<Conference[]>(this.apiUrl);
  }

  addConference(c: Conference): Observable<Conference> {
    return this.http.post<Conference>(this.apiUrl, c);
  }

  updateConference(id: number, c: Conference): Observable<Conference> {
    return this.http.put<Conference>(`${this.apiUrl}/${id}`, c);
  }

  deleteConference(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}

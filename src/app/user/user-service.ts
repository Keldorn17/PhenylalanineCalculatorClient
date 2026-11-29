import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ApiPath } from '../http/api-path';
import { UserRequest, UserResponse } from './user-types';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly httpClient = inject(HttpClient);
  private readonly currentUserSignal = signal<UserResponse | null>(null);

  public readonly currentUser = this.currentUserSignal.asReadonly();

  public deleteUser(): Observable<void> {
    return this.httpClient
      .delete<void>(ApiPath.user.delete)
      .pipe(tap(() => this.currentUserSignal.set(null)));
  }

  public patchUser(userRequest: UserRequest): Observable<UserResponse> {
    return this.httpClient
      .patch<UserResponse>(ApiPath.user.patch, userRequest)
      .pipe(tap((user) => this.currentUserSignal.set(user)));
  }

  public getUser(): Observable<UserResponse> {
    return this.httpClient
      .get<UserResponse>(ApiPath.user.get)
      .pipe(tap((user) => this.currentUserSignal.set(user)));
  }

  public clearUser(): void {
    this.currentUserSignal.set(null);
  }
}

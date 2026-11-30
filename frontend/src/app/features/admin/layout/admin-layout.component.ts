import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ModalPerfilComponent } from '../components/modal-perfil/modal-perfil.component';
import { ModalCrearReservaComponent } from '../components/modal-crear-reserva/modal-crear-reserva.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ModalPerfilComponent,
    ModalCrearReservaComponent
  ],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss'
})
export class AdminLayoutComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly currentYear = new Date().getFullYear();
  readonly isNavbarOpen = signal<boolean>(false);
  readonly isPerfilOpen = signal<boolean>(false);
  readonly isCrearReservaOpen = signal<boolean>(false);

  toggleNavbar(): void {
    this.isNavbarOpen.update(v => !v);
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/admin/login']);
      },
      error: () => {
        this.router.navigate(['/admin/login']);
      }
    });
  }

  onReservaCreada(): void {
    this.isCrearReservaOpen.set(false);
    window.location.reload();
  }
}

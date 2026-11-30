import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { ActualizarPerfilRequest } from '../../../../core/models/auth.models';

@Component({
  selector: 'app-modal-perfil',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './modal-perfil.component.html',
  styleUrl: './modal-perfil.component.scss'
})
export class ModalPerfilComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @Output() perfilActualizado = new EventEmitter<void>();

  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly showCurrentPass = signal<boolean>(false);
  readonly showNewPass = signal<boolean>(false);
  readonly showConfirmPass = signal<boolean>(false);

  readonly perfilForm: FormGroup = this.fb.group({
    nuevoUsuario: ['', [Validators.required, Validators.minLength(3)]],
    nombreCompleto: ['', [Validators.required, Validators.minLength(3)]],
    passwordActual: [''],
    nuevoPassword: [''],
    confirmarPassword: ['']
  });

  ngOnChanges(): void {
    if (this.isOpen) {
      const user = this.authService.currentUser();
      if (user) {
        this.perfilForm.patchValue({
          nuevoUsuario: user.usuario,
          nombreCompleto: user.nombreCompleto,
          passwordActual: '',
          nuevoPassword: '',
          confirmarPassword: ''
        });
      }
      this.errorMessage.set(null);
      this.successMessage.set(null);
    }
  }

  onSubmit(): void {
    if (this.perfilForm.invalid) {
      this.perfilForm.markAllAsTouched();
      return;
    }

    const { nuevoUsuario, nombreCompleto, passwordActual, nuevoPassword, confirmarPassword } = this.perfilForm.value;

    if (nuevoPassword && nuevoPassword !== confirmarPassword) {
      this.errorMessage.set('Las contraseñas nuevas no coinciden.');
      return;
    }

    if (nuevoPassword && !passwordActual) {
      this.errorMessage.set('Debe ingresar su contraseña actual para realizar el cambio.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const req: ActualizarPerfilRequest = {
      nuevoUsuario: nuevoUsuario.trim(),
      nombreCompleto: nombreCompleto.trim(),
      passwordActual: passwordActual ? passwordActual.trim() : null,
      nuevoPassword: nuevoPassword ? nuevoPassword.trim() : null
    };

    this.authService.actualizarPerfil(req).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        this.successMessage.set(res.mensaje || 'Perfil actualizado exitosamente.');
        this.perfilActualizado.emit();
        setTimeout(() => {
          this.closeModal();
        }, 1200);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.mensaje || 'No se pudo actualizar el perfil.');
      }
    });
  }

  closeModal(): void {
    this.close.emit();
  }
}

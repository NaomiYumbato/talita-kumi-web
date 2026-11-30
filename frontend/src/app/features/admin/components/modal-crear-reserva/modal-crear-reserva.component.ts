import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReservaService } from '../../../../core/services/reserva.service';
import { CrearReservaRequest } from '../../../../core/models/reserva.models';

@Component({
  selector: 'app-modal-crear-reserva',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './modal-crear-reserva.component.html',
  styleUrl: './modal-crear-reserva.component.scss'
})
export class ModalCrearReservaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly reservaService = inject(ReservaService);

  @Input() isOpen = false;
  @Output() close = new EventEmitter<void>();
  @Output() reservaCreada = new EventEmitter<void>();

  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly serviciosDisponibles = [
    { nombre: 'Manicura Semipermanente Clásica', precio: 50 },
    { nombre: 'Kapping Gel Fortalecedor', precio: 65 },
    { nombre: 'Soft Gel Tips Completos', precio: 90 },
    { nombre: 'Acrílicas Esculpidas con Estructura', precio: 120 },
    { nombre: 'Retiro Profesional de Uñas', precio: 20 },
    { nombre: 'Nail Art Personalizado Avanzado', precio: 40 }
  ];

  readonly horasDisponibles = [
    '09:00', '10:00', '11:00', '12:00',
    '14:00', '15:00', '16:00',
    '17:00', '18:00', '19:00'
  ];

  readonly reservaForm: FormGroup = this.fb.group({
    nombreCliente: ['', [Validators.required, Validators.minLength(2)]],
    telefono: ['', [Validators.required, Validators.pattern(/^[0-9+ ]{8,15}$/)]],
    fecha: ['', [Validators.required]],
    franjaHoraria: ['10:00', [Validators.required]],
    servicio: ['Manicura Semipermanente Clásica', [Validators.required]],
    total: [50, [Validators.required, Validators.min(1)]],
    notas: ['']
  });

  ngOnChanges(): void {
    if (this.isOpen) {
      const today = new Date().toISOString().split('T')[0];
      this.reservaForm.patchValue({
        nombreCliente: '',
        telefono: '',
        fecha: today,
        franjaHoraria: '10:00',
        servicio: 'Manicura Semipermanente Clásica',
        total: 50,
        notas: ''
      });
      this.errorMessage.set(null);
    }
  }

  onServicioChange(nombreServicio: string): void {
    const s = this.serviciosDisponibles.find(x => x.nombre === nombreServicio);
    if (s) {
      this.reservaForm.patchValue({ total: s.precio });
    }
  }

  onSubmit(): void {
    if (this.reservaForm.invalid) {
      this.reservaForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const req: CrearReservaRequest = {
      nombreCliente: this.reservaForm.value.nombreCliente.trim(),
      telefono: this.reservaForm.value.telefono.trim(),
      fecha: this.reservaForm.value.fecha,
      franjaHoraria: this.reservaForm.value.franjaHoraria,
      servicio: this.reservaForm.value.servicio,
      total: Number(this.reservaForm.value.total),
      notas: this.reservaForm.value.notas ? this.reservaForm.value.notas.trim() : ''
    };

    this.reservaService.crear(req).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.reservaCreada.emit();
        this.closeModal();
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.mensaje || 'Error al registrar la reserva manual.');
      }
    });
  }

  closeModal(): void {
    this.close.emit();
  }
}

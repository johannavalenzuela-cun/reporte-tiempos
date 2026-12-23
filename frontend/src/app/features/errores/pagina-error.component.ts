import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/services/auth.service';

const TEXTOS = {
  '404': {
    icono: 'pi-compass',
    titulo: 'Página no encontrada',
    mensaje: 'La dirección que buscas no existe o cambió de lugar.'
  },
  '403': {
    icono: 'pi-lock',
    titulo: 'No tienes permiso',
    mensaje: 'Tu rol no tiene acceso a esta sección. Si crees que es un error, habla con Recursos Humanos.'
  }
};

@Component({
  selector: 'app-pagina-error',
  standalone: true,
  imports: [RouterLink, ButtonModule],
  template: `
    <div class="panel error-pagina">
      <i class="pi {{ texto.icono }} icono" aria-hidden="true"></i>
      <p class="codigo">Error {{ tipo }}</p>
      <h1>{{ texto.titulo }}</h1>
      <p class="texto-2">{{ texto.mensaje }}</p>
      <a pButton [routerLink]="inicio" icon="pi pi-home" label="Volver al inicio"></a>
    </div>
  `,
  styles: [`
    .error-pagina { text-align: center; padding: 3rem 1.5rem; max-width: 560px; margin: 2rem auto; }
    .icono { font-size: 3rem; color: var(--tc-primary); }
    .codigo { margin: 1rem 0 0; font-weight: 700; color: var(--tc-text-2); letter-spacing: .05em; }
    h1 { margin: .3rem 0 .6rem; }
    a { margin-top: 1.2rem; color: #fff; }
  `]
})
export class PaginaErrorComponent {
  tipo: '404' | '403' = inject(ActivatedRoute).snapshot.data['tipo'] ?? '404';
  texto = TEXTOS[this.tipo];
  inicio = inject(AuthService).rutaInicio();
}

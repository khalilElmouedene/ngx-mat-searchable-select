import { Directive, EventEmitter, Input, OnDestroy, Output, Self } from '@angular/core';
import { MatSelect } from '@angular/material/select';
import { Subscription } from 'rxjs';

@Directive({
  selector: 'mat-select[matSelectInfiniteScroll]',
  standalone: true,
})
export class MatSelectInfiniteScrollDirective implements OnDestroy {
  @Input() complete = false;
  @Input() threshold = 0.8;
  @Output() infiniteScroll = new EventEmitter<void>();

  private subscription = new Subscription();
  private boundOnScroll = this.onScroll.bind(this);

  constructor(@Self() private matSelect: MatSelect) {
    this.subscription.add(
      this.matSelect.openedChange.subscribe((isOpen: boolean) => {
        if (isOpen) {
          setTimeout(() => this.attachScrollListener());
        } else {
          this.detachScrollListener();
        }
      })
    );
  }

  private attachScrollListener(): void {
    const panel = this.matSelect.panel?.nativeElement as HTMLElement | undefined;
    panel?.addEventListener('scroll', this.boundOnScroll);
  }

  private detachScrollListener(): void {
    const panel = this.matSelect.panel?.nativeElement as HTMLElement | undefined;
    panel?.removeEventListener('scroll', this.boundOnScroll);
  }

  private onScroll(event: Event): void {
    if (this.complete) return;
    const el = event.target as HTMLElement;
    const scrollRatio = (el.scrollTop + el.clientHeight) / el.scrollHeight;
    if (scrollRatio >= this.threshold) {
      this.infiniteScroll.emit();
    }
  }

  ngOnDestroy(): void {
    this.detachScrollListener();
    this.subscription.unsubscribe();
  }
}

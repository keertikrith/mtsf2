import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { RewardService } from '../../services/reward.service';
import { RewardSummary } from '../../models/models';

@Component({
    selector: 'app-rewards',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './rewards.component.html',
    styleUrls: ['./rewards.component.css']
})
export class RewardsComponent implements OnInit {

    rewardSummary: RewardSummary | null = null;
    isLoading = true;
    errorMessage = '';

    // ── Slider state ────────────────────────────────────────────────────────────
    @ViewChild('sliderTrack') sliderTrack!: ElementRef<HTMLElement>;

    readonly THUMB_W = 52;      // px width of the thumb
    readonly TRACK_H = 60;      // track height for reference

    sliderPosition = 0;         // current thumb left offset
    sliderFill = 0;             // fill bar width
    maxSlide = 0;               // calculated max travel distance
    isDragging = false;
    dragStartX = 0;
    dragStartPos = 0;

    // ── Redeem state ─────────────────────────────────────────────────────────────
    redeemPending = false;      // slider dragged to end, awaiting confirm
    isRedeeming = false;        // HTTP in progress
    redeemSuccess = false;
    redeemError = '';
    lastRedeemedPoints = 0;
    lastRedeemedAmount = 0;

    constructor(
        private authService: AuthService,
        private rewardService: RewardService
    ) { }

    ngOnInit(): void {
        const account = this.authService.getCurrentAccount();
        if (account) {
            this.rewardService.getRewardSummary(account.id).subscribe({
                next: (summary) => {
                    this.rewardSummary = summary;
                    this.isLoading = false;
                },
                error: () => {
                    this.errorMessage = 'Failed to load reward data';
                    this.isLoading = false;
                }
            });
        }
    }

    // ── Slider: mouse events ────────────────────────────────────────────────────
    onMouseDown(event: MouseEvent): void {
        this.startDrag(event.clientX);
        event.preventDefault();
    }

    @HostListener('document:mousemove', ['$event'])
    onMouseMove(event: MouseEvent): void {
        if (this.isDragging) {
            this.moveDrag(event.clientX);
        }
    }

    @HostListener('document:mouseup')
    onMouseUp(): void {
        if (this.isDragging) {
            this.endDrag();
        }
    }

    // ── Slider: touch events ────────────────────────────────────────────────────
    onTouchStart(event: TouchEvent): void {
        this.startDrag(event.touches[0].clientX);
        event.preventDefault();
    }

    onTouchMove(event: TouchEvent): void {
        if (this.isDragging) {
            this.moveDrag(event.touches[0].clientX);
        }
    }

    onTouchEnd(): void {
        this.endDrag();
    }

    // ── Slider: core logic ──────────────────────────────────────────────────────
    private startDrag(clientX: number): void {
        if (!this.sliderTrack) return;
        this.maxSlide = this.sliderTrack.nativeElement.clientWidth - this.THUMB_W;
        this.isDragging = true;
        this.dragStartX = clientX;
        this.dragStartPos = this.sliderPosition;
        this.redeemError = '';
    }

    private moveDrag(clientX: number): void {
        const delta = clientX - this.dragStartX;
        const newPos = Math.min(Math.max(0, this.dragStartPos + delta), this.maxSlide);
        this.sliderPosition = newPos;
        this.sliderFill = newPos;
    }

    private endDrag(): void {
        this.isDragging = false;
        // Threshold: >82% of track = trigger
        if (this.maxSlide > 0 && this.sliderPosition >= this.maxSlide * 0.82) {
            // Lock at end and show confirm
            this.sliderPosition = this.maxSlide;
            this.sliderFill = this.maxSlide;
            this.redeemPending = true;
        } else {
            // Snap back
            this.sliderPosition = 0;
            this.sliderFill = 0;
        }
    }

    // ── Redeem actions ──────────────────────────────────────────────────────────
    confirmRedeem(): void {
        if (!this.rewardSummary) return;
        const account = this.authService.getCurrentAccount();
        if (!account) return;

        this.isRedeeming = true;
        this.redeemError = '';
        const pts = this.rewardSummary.availablePoints;

        this.rewardService.redeemPoints(account.id, pts).subscribe({
            next: (res) => {
                this.lastRedeemedPoints = res.pointsRedeemed;
                this.lastRedeemedAmount = res.amountCredited;
                this.isRedeeming = false;
                this.redeemPending = false;
                this.redeemSuccess = true;

                // Refresh summary after redemption
                this.rewardService.getRewardSummary(account.id).subscribe({
                    next: (summary) => { this.rewardSummary = summary; }
                });
            },
            error: (err) => {
                this.isRedeeming = false;
                this.redeemPending = false;
                this.sliderPosition = 0;
                this.sliderFill = 0;
                this.redeemError = err?.error?.message || 'Redemption failed. Please try again.';
            }
        });
    }

    cancelRedeem(): void {
        this.redeemPending = false;
        this.sliderPosition = 0;
        this.sliderFill = 0;
    }
}

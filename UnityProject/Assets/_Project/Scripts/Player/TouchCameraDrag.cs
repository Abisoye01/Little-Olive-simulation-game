using UnityEngine;
using UnityEngine.UIElements;

namespace LittleOlive.Player
{
    public sealed class TouchCameraDrag : MonoBehaviour
    {
        [SerializeField] private VisualElement lookArea;
        private int activePointerId = int.MinValue;
        private Vector2 pendingDelta;

        public void Initialize(VisualElement area)
        {
            if (lookArea != null)
            {
                lookArea.UnregisterCallback<PointerDownEvent>(OnPointerDown);
                lookArea.UnregisterCallback<PointerMoveEvent>(OnPointerMove);
                lookArea.UnregisterCallback<PointerUpEvent>(OnPointerUp);
                lookArea.UnregisterCallback<PointerCancelEvent>(OnPointerCancel);
            }

            lookArea = area ?? throw new System.ArgumentNullException(nameof(area));
            lookArea.RegisterCallback<PointerDownEvent>(OnPointerDown);
            lookArea.RegisterCallback<PointerMoveEvent>(OnPointerMove);
            lookArea.RegisterCallback<PointerUpEvent>(OnPointerUp);
            lookArea.RegisterCallback<PointerCancelEvent>(OnPointerCancel);
        }

        public Vector2 ConsumeDelta()
        {
            var result = pendingDelta;
            pendingDelta = Vector2.zero;
            return result;
        }

        private void OnPointerDown(PointerDownEvent eventData)
        {
            if (activePointerId != int.MinValue)
                return;

            activePointerId = eventData.pointerId;
            lookArea.CapturePointer(activePointerId);
            eventData.StopPropagation();
        }

        private void OnPointerMove(PointerMoveEvent eventData)
        {
            if (eventData.pointerId == activePointerId && lookArea.HasPointerCapture(activePointerId))
            {
                pendingDelta += eventData.deltaPosition;
                eventData.StopPropagation();
            }
        }

        private void OnPointerUp(PointerUpEvent eventData)
        {
            if (eventData.pointerId == activePointerId)
                ReleasePointer(eventData.pointerId);
        }

        private void OnPointerCancel(PointerCancelEvent eventData)
        {
            if (eventData.pointerId == activePointerId)
                ReleasePointer(eventData.pointerId);
        }

        private void ReleasePointer(int pointerId)
        {
            if (lookArea.HasPointerCapture(pointerId))
                lookArea.ReleasePointer(pointerId);

            activePointerId = int.MinValue;
        }

        private void OnEnable()
        {
            if (lookArea != null)
                Initialize(lookArea);
        }

        private void OnDisable()
        {
            if (activePointerId != int.MinValue)
                ReleasePointer(activePointerId);

            pendingDelta = Vector2.zero;
            if (lookArea != null)
            {
                lookArea.UnregisterCallback<PointerDownEvent>(OnPointerDown);
                lookArea.UnregisterCallback<PointerMoveEvent>(OnPointerMove);
                lookArea.UnregisterCallback<PointerUpEvent>(OnPointerUp);
                lookArea.UnregisterCallback<PointerCancelEvent>(OnPointerCancel);
            }
        }
    }
}

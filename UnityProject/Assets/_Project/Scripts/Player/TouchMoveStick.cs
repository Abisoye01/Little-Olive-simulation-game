using UnityEngine;
using UnityEngine.UIElements;

namespace LittleOlive.Player
{
    public sealed class TouchMoveStick : MonoBehaviour
    {
        [SerializeField] private VisualElement background;
        [SerializeField] private VisualElement handle;
        [SerializeField, Range(0.1f, 0.8f)] private float handleTravel = 0.42f;

        private Vector2 value;
        private int activePointerId = int.MinValue;
        private float radius;

        public Vector2 Value => value;

        public void Initialize(VisualElement track, VisualElement stickHandle)
        {
            if (background != null)
                background.UnregisterCallback<PointerDownEvent>(OnPointerDown);
            if (background != null)
                background.UnregisterCallback<PointerMoveEvent>(OnPointerMove);
            if (background != null)
                background.UnregisterCallback<PointerUpEvent>(OnPointerUp);
            if (background != null)
                background.UnregisterCallback<PointerCancelEvent>(OnPointerCancel);

            background = track ?? throw new System.ArgumentNullException(nameof(track));
            handle = stickHandle ?? throw new System.ArgumentNullException(nameof(stickHandle));
            background.RegisterCallback<PointerDownEvent>(OnPointerDown);
            background.RegisterCallback<PointerMoveEvent>(OnPointerMove);
            background.RegisterCallback<PointerUpEvent>(OnPointerUp);
            background.RegisterCallback<PointerCancelEvent>(OnPointerCancel);
        }

        private void OnPointerDown(PointerDownEvent eventData)
        {
            if (activePointerId != int.MinValue)
                return;

            activePointerId = eventData.pointerId;
            radius = Mathf.Min(background.resolvedStyle.width, background.resolvedStyle.height) * 0.5f;
            background.CapturePointer(activePointerId);
            SetValue(eventData.position);
            eventData.StopPropagation();
        }

        private void OnPointerMove(PointerMoveEvent eventData)
        {
            if (eventData.pointerId == activePointerId && background.HasPointerCapture(activePointerId))
            {
                SetValue(eventData.position);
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

        private void SetValue(Vector2 pointerPosition)
        {
            if (radius <= 0f)
                return;

            var localPoint = background.WorldToLocal(pointerPosition);
            var center = background.contentRect.center;
            value = Vector2.ClampMagnitude((localPoint - center) / (radius * handleTravel), 1f);
            var offset = value * radius * handleTravel;
            handle.style.translate = new Translate(offset.x, -offset.y);
        }

        private void ReleasePointer(int pointerId)
        {
            if (background.HasPointerCapture(pointerId))
                background.ReleasePointer(pointerId);

            activePointerId = int.MinValue;
            value = Vector2.zero;
            if (handle != null)
                handle.style.translate = new Translate(0, 0);
        }

        private void OnEnable()
        {
            if (background != null)
                Initialize(background, handle);
        }

        private void OnDisable()
        {
            if (activePointerId != int.MinValue)
                ReleasePointer(activePointerId);

            if (background != null)
            {
                background.UnregisterCallback<PointerDownEvent>(OnPointerDown);
                background.UnregisterCallback<PointerMoveEvent>(OnPointerMove);
                background.UnregisterCallback<PointerUpEvent>(OnPointerUp);
                background.UnregisterCallback<PointerCancelEvent>(OnPointerCancel);
            }
        }
    }
}

using System;
using System.Collections.Generic;
using LittleOlive.Player;
using LittleOlive.Restaurant;
using UnityEngine;
using UnityEngine.UIElements;

namespace LittleOlive.UI
{
    [RequireComponent(typeof(UIDocument))]
    public sealed class RestaurantHudController : MonoBehaviour
    {
        [SerializeField] private RestaurantCatalog catalog;
        [SerializeField] private RestaurantDayController restaurant;
        [SerializeField] private ThirdPersonRestaurantPlayer player;

        private readonly Dictionary<string, Label> stockLabels = new Dictionary<string, Label>(StringComparer.Ordinal);
        private UIDocument document;
        private VisualElement root;
        private VisualElement recipeCard;
        private VisualElement marketCard;
        private VisualElement toast;
        private Label toastLabel;
        private TouchMoveStick moveStick;
        private TouchCameraDrag lookDrag;
        private float toastRemaining;
        private bool marketVisible;

        private void Awake()
        {
            document = GetComponent<UIDocument>();
            root = document.rootVisualElement;
            if (catalog == null)
            {
                Debug.LogError("Assign the restaurant catalog to the HUD.", this);
                enabled = false;
                return;
            }

            if (restaurant == null)
                restaurant = FindObjectOfType<RestaurantDayController>();
            if (player == null)
                player = FindObjectOfType<ThirdPersonRestaurantPlayer>();
            if (restaurant == null || player == null)
            {
                Debug.LogError("The HUD needs an active restaurant controller and third-person player.", this);
                enabled = false;
                return;
            }

            recipeCard = root.Q("recipe-card");
            marketCard = root.Q("market-card");
            toast = root.Q("toast");
            toastLabel = root.Q<Label>("toast-message");

            root.Q<Button>("nav-restaurant").clicked += ShowRestaurant;
            root.Q<Button>("nav-market").clicked += ShowMarket;
            root.Q<Button>("shift-button").clicked += HandleShiftButton;
            root.Q<Button>("close-button").clicked += HandleCloseButton;
            root.Q<Button>("mobile-interact").clicked += player.InteractWithNearestGuest;
            root.Q<Button>("decor-button").clicked += restaurant.UpgradeRestaurant;
            root.Q<Button>("chef-button").clicked += restaurant.HireSousChef;

            restaurant.Feedback += ShowFeedback;
            player.InteractionFeedback += ShowFeedback;

            BuildRecipeList();
            BuildMarketList();
            SetupMobileControls();
            SetPanel(false);
            Refresh();
            ShowFeedback("Walk up to your kitchen counter, then open the doors to welcome guests.");
        }

        private void OnDestroy()
        {
            if (restaurant != null)
                restaurant.Feedback -= ShowFeedback;
            if (player != null)
                player.InteractionFeedback -= ShowFeedback;
        }

        private void Start()
        {
            Refresh();
        }

        private void Update()
        {
            root.EnableInClassList("tablet", Screen.width <= 900);
            root.EnableInClassList("mobile", Application.isMobilePlatform ||
                (Input.touchSupported && Screen.width <= 650));

            if (toastRemaining <= 0f)
                return;

            toastRemaining -= Time.deltaTime;
            if (toastRemaining <= 0f)
                toast.RemoveFromClassList("visible");
        }

        public void ShowMarket()
        {
            marketVisible = true;
            SetPanel(true);
            Refresh();
        }

        public void ShowRestaurant()
        {
            marketVisible = false;
            SetPanel(false);
            Refresh();
        }

        private void BuildRecipeList()
        {
            var list = root.Q<ScrollView>("recipe-list");
            list.Clear();
            root.Q<Label>("menu-count").text = $"{catalog.Recipes.Count:00} ITEMS";

            foreach (var recipe in catalog.Recipes)
            {
                var row = new VisualElement();
                row.AddToClassList("recipe-row");

                var icon = new VisualElement();
                icon.AddToClassList("recipe-icon");
                if (recipe.MenuIcon != null)
                {
                    icon.style.backgroundImage = new StyleBackground(recipe.MenuIcon.texture);
                    icon.style.backgroundScaleMode = ScaleMode.ScaleToFit;
                }
                else
                {
                    icon.Add(new Label("✦"));
                }
                row.Add(icon);

                var name = new Label(recipe.DisplayName);
                name.AddToClassList("recipe-name");
                row.Add(name);

                var price = new Label();
                price.AddToClassList("recipe-price");
                row.Add(price);

                var stock = new Label();
                stock.AddToClassList("recipe-stock");
                row.Add(stock);

                var priceButton = new Button { text = "FAIR" };
                priceButton.AddToClassList("price-button");
                row.Add(priceButton);
                priceButton.clicked += () => CyclePrice(recipe, price, priceButton);
                priceButton.RegisterCallback<MouseEnterEvent>(_ => ShowFeedback($"Set the price for {recipe.DisplayName}."));
                list.Add(row);

                var capturedRecipe = recipe;
                var capturedPrice = price;
                var capturedStock = stock;
                var capturedButton = priceButton;
                row.userData = new Action(() => UpdateRecipeRow(capturedRecipe, capturedPrice, capturedStock, capturedButton));
            }

            RefreshRecipeRows();
        }

        private void BuildMarketList()
        {
            var list = root.Q<ScrollView>("market-list");
            list.Clear();
            stockLabels.Clear();

            foreach (var ingredient in catalog.Market)
            {
                var row = new VisualElement();
                row.AddToClassList("market-row");

                var name = new Label(ingredient.DisplayName);
                name.AddToClassList("market-name");
                row.Add(name);

                var stock = new Label();
                stock.AddToClassList("market-quantity");
                row.Add(stock);
                stockLabels[ingredient.IngredientId] = stock;

                var buy = new Button(() => BuyPack(ingredient.IngredientId))
                {
                    text = $"+{ingredient.PackSize} · ${ingredient.PackPrice}"
                };
                buy.AddToClassList("market-buy-button");
                row.Add(buy);

                var capturedIngredient = ingredient;
                var capturedStock = stock;
                var capturedButton = buy;
                row.userData = new Action(() => UpdateMarketRow(capturedIngredient, capturedStock, capturedButton));
                list.Add(row);
            }

            RefreshMarketRows();
        }

        private void SetupMobileControls()
        {
            var stick = root.Q("move-stick");
            var stickHandle = root.Q("move-stick-handle");
            moveStick = player.GetComponent<TouchMoveStick>();
            if (moveStick == null)
                moveStick = player.gameObject.AddComponent<TouchMoveStick>();
            moveStick.Initialize(stick, stickHandle);

            var look = root.Q("look-area");
            lookDrag = player.GetComponent<TouchCameraDrag>();
            if (lookDrag == null)
                lookDrag = player.gameObject.AddComponent<TouchCameraDrag>();
            lookDrag.Initialize(look);

            var run = root.Q<Button>("mobile-run");
            run.RegisterCallback<PointerDownEvent>(OnRunPointerDown);
            run.RegisterCallback<PointerUpEvent>(OnRunPointerUp);
            run.RegisterCallback<PointerCancelEvent>(OnRunPointerCancel);
        }

        private void OnRunPointerDown(PointerDownEvent eventData)
        {
            player.SetMobileRunHeld(true);
            eventData.StopPropagation();
        }

        private void OnRunPointerUp(PointerUpEvent eventData)
        {
            player.SetMobileRunHeld(false);
            eventData.StopPropagation();
        }

        private void OnRunPointerCancel(PointerCancelEvent eventData)
        {
            player.SetMobileRunHeld(false);
            eventData.StopPropagation();
        }

        private void HandleShiftButton()
        {
            if (restaurant.Simulation.State.doorsOpen)
                restaurant.CloseShift();
            else
                restaurant.OpenShift();
            Refresh();
        }

        private void HandleCloseButton()
        {
            restaurant.CloseShift();
            Refresh();
        }

        private void BuyPack(string ingredientId)
        {
            restaurant.BuyIngredients(ingredientId);
            Refresh();
        }

        private void CyclePrice(RecipeDefinition recipe, Label priceLabel, Button priceButton)
        {
            if (priceButton == null)
                return;

            var nextPrice = (MenuPrice)(((int)restaurant.Simulation.State.GetPrice(recipe.RecipeId) + 1) %
                                        Enum.GetValues(typeof(MenuPrice)).Length);
            restaurant.SetRecipePrice(recipe.RecipeId, nextPrice);
            UpdateRecipeRow(recipe, priceLabel, null, priceButton);
            RefreshMarketRows();
        }

        private void SetPanel(bool showMarket)
        {
            recipeCard.EnableInClassList("hidden", showMarket);
            marketCard.EnableInClassList("hidden", !showMarket);
            root.Q<Button>("nav-restaurant").EnableInClassList("selected", !showMarket);
            root.Q<Button>("nav-market").EnableInClassList("selected", showMarket);
        }

        private void Refresh()
        {
            if (restaurant == null || restaurant.Simulation == null)
                return;

            var state = restaurant.Simulation.State;
            root.Q<Label>("day-value").text = state.day.ToString("00");
            root.Q<Label>("wallet-value").text = $"${state.wallet:N0}";
            root.Q<Label>("reputation-value").text = (1 + Mathf.FloorToInt(state.reputation / 6f)).ToString("0.0");
            root.Q<Label>("guest-count").text = $"{state.guestsServedToday} / {restaurant.Simulation.GuestsPerDay} GUESTS";
            root.Q("guest-meter").style.width = Length.Percent(
                restaurant.Simulation.GuestsPerDay == 0 ? 0f :
                Mathf.Clamp01((float)state.guestsServedToday / restaurant.Simulation.GuestsPerDay) * 100f);

            var goal = Mathf.Min(catalog.DailyGoal, restaurant.Simulation.GuestsPerDay);
            var progress = Mathf.Min(state.guestsServedToday, goal);
            root.Q<Label>("goal-progress-label").text = state.goalRewardClaimed
                ? $"Lovely work. Your ${catalog.DailyGoalReward} bonus is in your wallet."
                : $"Serve {Mathf.Max(0, goal - progress)} more guests to earn ${catalog.DailyGoalReward}.";
            root.Q("goal-meter").style.width = Length.Percent(
                goal <= 0 ? 0f : Mathf.Clamp01((float)progress / goal) * 100f);

            var open = state.doorsOpen;
            root.Q<Label>("action-title").text = open ? "A lovely day is underway." : "Ready for a lovely day?";
            root.Q<Label>("action-description").text = open
                ? $"{state.orders.Count} guests are still enjoying their visit."
                : "Open the doors and welcome your first guests.";
            root.Q<Button>("shift-button").text = open ? "CLOSE UP FOR TODAY   →" : "OPEN THE RESTAURANT   →";
            root.Q<Button>("close-button").EnableInClassList("hidden", !open);
            root.Q<Label>("guest-caption").text = !open
                ? "Your first guests are on their way."
                : state.orders.Count == 0 ? "Everyone's been served. What a lovely shift!" : "Your guests are waiting for you.";

            RefreshRecipeRows();
            RefreshMarketRows();
        }

        private void RefreshRecipeRows()
        {
            foreach (var row in root.Q<ScrollView>("recipe-list").Children())
                (row.userData as Action)?.Invoke();
        }

        private void UpdateRecipeRow(RecipeDefinition recipe, Label price, Label stock, Button priceButton)
        {
            var state = restaurant.Simulation.State;
            var level = state.GetPrice(recipe.RecipeId);
            var multiplier = level == MenuPrice.Cozy ? 0.85f : level == MenuPrice.Premium ? 1.25f : 1f;
            price.text = $"${Mathf.RoundToInt(recipe.BasePrice * multiplier)}";
            priceButton.text = level == MenuPrice.Cozy ? "COZY" : level == MenuPrice.Premium ? "PREM" : "FAIR";
            priceButton.SetEnabled(!state.doorsOpen);

            if (stock == null)
                return;

            var ready = true;
            var minimumAvailable = int.MaxValue;
            foreach (var requirement in recipe.Ingredients)
            {
                var available = state.GetStock(requirement.IngredientId) / requirement.Quantity;
                minimumAvailable = Mathf.Min(minimumAvailable, available);
                ready &= available > 0;
            }
            stock.text = minimumAvailable == int.MaxValue ? "—" : $"{minimumAvailable}×";
            stock.style.color = ready ? new StyleColor(new Color(0.69f, 0.79f, 0.66f)) :
                new StyleColor(new Color(0.85f, 0.61f, 0.47f));
        }

        private void RefreshMarketRows()
        {
            if (restaurant == null || restaurant.Simulation == null)
                return;

            foreach (var ingredient in catalog.Market)
            {
                if (!stockLabels.TryGetValue(ingredient.IngredientId, out var label))
                    continue;

                label.text = $"{restaurant.Simulation.State.GetStock(ingredient.IngredientId)} in stock";
                var row = label.parent;
                var button = row.Q<Button>();
                button.SetEnabled(restaurant.Simulation.State.wallet >= ingredient.PackPrice);
            }

            var state = restaurant.Simulation.State;
            var decorButton = root.Q<Button>("decor-button");
            decorButton.text = state.decorated ? "DINING ROOM DECORATED  ✓" :
                $"MAKE THE DINING ROOM COZIER · ${catalog.DecorCost}";
            decorButton.SetEnabled(!state.decorated && state.wallet >= catalog.DecorCost);

            var chefButton = root.Q<Button>("chef-button");
            chefButton.text = state.hasSousChef ? "YOUR SOUS-CHEF IS ON THE TEAM  ✓" :
                $"WELCOME A SOUS-CHEF · ${catalog.SousChefCost}";
            chefButton.SetEnabled(!state.hasSousChef && state.wallet >= catalog.SousChefCost);
        }

        private void ShowFeedback(string message)
        {
            if (toast == null || toastLabel == null)
                return;

            toastLabel.text = message;
            toast.AddToClassList("visible");
            toastRemaining = 2.8f;
            Refresh();
        }
    }
}

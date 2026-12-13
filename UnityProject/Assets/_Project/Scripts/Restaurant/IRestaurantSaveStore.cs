namespace LittleOlive.Restaurant
{
    public interface IRestaurantSaveStore
    {
        bool TryLoad(out RestaurantSaveData save);
        void Save(RestaurantSaveData save);
    }
}

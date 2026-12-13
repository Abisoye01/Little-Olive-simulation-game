using System;
using System.IO;
using UnityEngine;

namespace LittleOlive.Restaurant
{
    public sealed class JsonFileRestaurantSaveStore : IRestaurantSaveStore
    {
        private readonly string savePath;
        private readonly string temporaryPath;

        public JsonFileRestaurantSaveStore(string fileName = "little-olive-save.json")
        {
            if (string.IsNullOrWhiteSpace(fileName) || fileName.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0)
                throw new ArgumentException("Save file name must be a valid file name.", nameof(fileName));

            savePath = Path.Combine(Application.persistentDataPath, fileName);
            temporaryPath = savePath + ".tmp";
        }

        public bool TryLoad(out RestaurantSaveData save)
        {
            if (!File.Exists(savePath))
            {
                save = null;
                return false;
            }

            var json = File.ReadAllText(savePath);
            save = JsonUtility.FromJson<RestaurantSaveData>(json);
            if (save == null || save.schemaVersion != 1)
                throw new InvalidDataException("Restaurant save is empty or uses an unsupported schema.");

            return true;
        }

        public void Save(RestaurantSaveData save)
        {
            if (save == null)
                throw new ArgumentNullException(nameof(save));

            var directory = Path.GetDirectoryName(savePath);
            Directory.CreateDirectory(directory);
            File.WriteAllText(temporaryPath, JsonUtility.ToJson(save, true));

            if (File.Exists(savePath))
                File.Replace(temporaryPath, savePath, null);
            else
                File.Move(temporaryPath, savePath);
        }
    }
}

#include <iostream>
#include <string>
#include <emscripten/emscripten.h>

// Declare the external C function from the Kociemba library
extern "C" {
    // This is the function inside search.c that does the heavy lifting
    char* solution(const char* facelets, int maxDepth, int timeOut, int useSeparator, const char* cacheDir);
}

extern "C" {
    EMSCRIPTEN_KEEPALIVE
    const char* getSolution(const char* faceletString) {
        // Kociemba parameters:
        // maxDepth = 24 (max moves allowed)
        // timeOut = 0 (no timeout)
        // useSeparator = 0 (don't format with details, just give the moves)
        // cacheDir = NULL (no caching needed for browser memory)
        char* result = solution(faceletString, 24, 0, 0, NULL);
        
        // If the library returns an error (like an invalid cube state), handle it gracefully
        if (result == nullptr) {
            return "Error: Invalid Cube Scramble!";
        }
        
        return result;
    }
}

int main() {
    std::cout << "WASM Kociemba Engine Loaded Successfully." << std::endl;
    return 0;
}
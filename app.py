import time
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

#state global untuk statistik (ini direset setiap AI jalan)
nodes_explored = 0
nodes_pruned_alpha = 0
nodes_pruned_beta = 0

def is_terminal(heaps):
    return all(h == 0 for h in heaps)

def minimax_ab(heaps, is_maximizing, alpha, beta, use_pruning):
    global nodes_explored, nodes_pruned_alpha, nodes_pruned_beta
    nodes_explored += 1

    if is_terminal(heaps):
        return -1 if is_maximizing else 1  #pemain yang mengambil makan terakhir yang menang

    if is_maximizing:
        best = -2
        for i in range(len(heaps)):
            for take in range(1, min(3, heaps[i]) + 1):
                new_heaps = heaps[:]
                new_heaps[i] -= take
                
                #rekursi
                score = minimax_ab(new_heaps, False, alpha, beta, use_pruning)
                best = max(best, score)
                
                if use_pruning:
                    alpha = max(alpha, best)
                    if beta <= alpha:
                        nodes_pruned_alpha += 1
                        return best
        return best
    else:
        best = 2
        for i in range(len(heaps)):
            for take in range(1, min(3, heaps[i]) + 1):
                new_heaps = heaps[:]
                new_heaps[i] -= take
                
                #rekursi
                score = minimax_ab(new_heaps, True, alpha, beta, use_pruning)
                best = min(best, score)
                
                if use_pruning:
                    beta = min(beta, best)
                    if beta <= alpha:
                        nodes_pruned_beta += 1
                        return best
        return best

@app.route('/get-move', methods=['POST'])
def get_move():
    global nodes_explored, nodes_pruned_alpha, nodes_pruned_beta
    
    #reset 
    nodes_explored = 0
    nodes_pruned_alpha = 0
    nodes_pruned_beta = 0
    
    data = request.json
    heaps = data.get('heaps', [1, 3, 5, 7])
    mode = data.get('mode', 'alphabeta') #user pilih mode'minimax' atau 'alphabeta'
    
    use_pruning = (mode == 'alphabeta')
    
    best_score = -2
    best_move = None
    
    t_start = time.perf_counter()
    
    #mencari langkah terbaik di level pertama
    for i in range(len(heaps)):
        for take in range(1, min(3, heaps[i]) + 1):
            new_heaps = heaps[:]
            new_heaps[i] -= take
            
            #call fungsi rekursif
            score = minimax_ab(new_heaps, False, -2, 2, use_pruning)
            
            if score > best_score:
                best_score = score
                best_move = {"index": i, "count": take}
    
    elapsed = time.perf_counter() - t_start
    
    return jsonify({
        "move": best_move,
        "stats": {
            "nodes": nodes_explored,
            "pruned_alpha": nodes_pruned_alpha,
            "pruned_beta": nodes_pruned_beta,
            "total_pruned": nodes_pruned_alpha + nodes_pruned_beta,
            "time": f"{elapsed:.4f}s"
        }
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
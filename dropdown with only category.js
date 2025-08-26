<script>
(function($){
  // Configuration - customize these selectors based on your WordPress output
  var config = {
    categoryFilterSelector: '.e-filter:first', // First filter is category
    tagFilterSelector: '.e-filter:last',       // Last filter is tags
    // Alternative: use specific classes if available
    // categoryFilterSelector: '.filter-categories',
    // tagFilterSelector: '.filter-tags',
    
    // Define category-tag relationships (customize based on your content)
    relationships: {
      // If you know the relationships, define them here:
      // 'category-slug': ['tag1', 'tag2', 'tag3'],
      // 'electronics': ['smartphone', 'laptop', 'tablet'],
      // 'clothing': ['shirt', 'pants', 'shoes'],
      
      // Or leave empty to auto-detect from data attributes or text matching
    },
    
    // Auto-detect relationships based on similar text/keywords
    autoDetectRelationships: true
  };

  // Store original tag options for restoration
  var originalTagOptions = {};
  
  function autoDetectRelationships($categoryButtons, $tagButtons) {
    var relationships = {};
    
    $categoryButtons.each(function(){
      var $catBtn = $(this);
      var catValue = $catBtn.data('filter') || $catBtn.attr('data-filter');
      var catText = $.trim($catBtn.text()).toLowerCase();
      
      relationships[catValue] = [];
      
      $tagButtons.each(function(){
        var $tagBtn = $(this);
        var tagValue = $tagBtn.data('filter') || $tagBtn.attr('data-filter');
        var tagText = $.trim($tagBtn.text()).toLowerCase();
        
        // Check if tag has data-category attribute
        var tagCategory = $tagBtn.data('category') || $tagBtn.attr('data-category');
        if(tagCategory === catValue) {
          relationships[catValue].push(tagValue);
          return;
        }
        
        // Auto-detect based on text similarity or keywords
        if(tagText.includes(catText) || catText.includes(tagText)) {
          relationships[catValue].push(tagValue);
        }
        
        // Add more intelligent matching here based on your specific needs
        // For example, if category is 'tech' and tag contains 'phone', 'computer', etc.
      });
    });
    
    return relationships;
  }
  
  function initDropdown(scope){
    $(scope).find('.e-filter').not('[data-has-dropdown]').each(function(){
      var $wrap = $(this);
      var $buttons = $wrap.find('.e-filter-item');
      if(!$buttons.length) return;
      
      // Identify if this is category or tag filter
      var isCategory = $(this).is(config.categoryFilterSelector);
      var isTag = $(this).is(config.tagFilterSelector);
      
      // Build select
      var $select = $('<select class="e-filter-dropdown" aria-label="Filter"></select>');
      
      // Add default option
      var defaultText = isCategory ? 'All Categories' : (isTag ? 'All Tags' : 'All Filters');
      $select.append($('<option/>', { value: '*', text: defaultText }));
      
      // Store original options for tag filters
      if(isTag) {
        originalTagOptions[$wrap[0]] = [];
      }
      
      $buttons.each(function(){
        var $b = $(this);
        var val = $b.data('filter') || $b.attr('data-filter') || $.trim($b.text()).toLowerCase().replace(/\s+/g, '-');
        var text = $.trim($b.text());
        var isActive = $b.attr('aria-pressed') === 'true' || $b.hasClass('active');
        
        var $opt = $('<option/>', { 
          value: val, 
          text: text
        });
        
        if(isActive) $opt.prop('selected', true);
        $select.append($opt);
        
        // Store original tag options
        if(isTag) {
          originalTagOptions[$wrap[0]].push({
            value: val,
            text: text,
            element: $b
          });
        }
      });
      
      // Insert & mark as initialized
      $wrap.prepend($select).attr('data-has-dropdown','1');
      
      // Mark filter type
      if(isCategory) $wrap.attr('data-filter-role', 'category');
      if(isTag) $wrap.attr('data-filter-role', 'tag');
      
      // Hide original buttons
      $buttons.addClass('is-hidden-by-dropdown');
      
      // Handle dropdown changes
      $select.on('change', function(){
        var v = this.value;
        
        // Find and click the corresponding button
        if(v === '*') {
          // Click the "all" button or first button if no specific "all" button
          var $allBtn = $buttons.filter('[data-filter="*"], [data-filter="all"], [data-filter=""]').first();
          if(!$allBtn.length) $allBtn = $buttons.first();
          
          if($allBtn.length) {
            if($allBtn[0].click) $allBtn[0].click();
            else $allBtn.trigger('click');
          }
        } else {
          var btn = $buttons.filter(function(){ 
            return $(this).data('filter') == v || $(this).attr('data-filter') == v; 
          })[0];
          
          if(btn && typeof btn.click === 'function'){ 
            btn.click(); 
          } else { 
            $(btn).trigger('click'); 
          }
        }
        
        // Handle cascading for category filters
        if(isCategory) {
          updateTagFilters(v);
        }
      });
      
      // Keep dropdown in sync when buttons are clicked
      $wrap.on('click', '.e-filter-item', function(){
        var selectedVal = $(this).data('filter') || $(this).attr('data-filter');
        $select.val(selectedVal);
        
        if(isCategory) {
          updateTagFilters(selectedVal);
        }
      });
    });
    
    // Set up relationships after both filters are initialized
    setTimeout(function(){
      setupRelationships();
    }, 100);
  }
  
  function setupRelationships() {
    var $categoryFilter = $(config.categoryFilterSelector);
    var $tagFilter = $(config.tagFilterSelector);
    
    if(!$categoryFilter.length || !$tagFilter.length) return;
    
    var $categoryButtons = $categoryFilter.find('.e-filter-item');
    var $tagButtons = $tagFilter.find('.e-filter-item');
    
    // Use configured relationships or auto-detect
    if(Object.keys(config.relationships).length === 0 && config.autoDetectRelationships) {
      config.relationships = autoDetectRelationships($categoryButtons, $tagButtons);
    }
  }
  
  function updateTagFilters(selectedCategory) {
    var $tagFilter = $(config.tagFilterSelector);
    if(!$tagFilter.length) return;
    
    var $tagSelect = $tagFilter.find('.e-filter-dropdown');
    var $tagOptions = $tagSelect.find('option');
    
    // Reset to "All Tags"
    $tagSelect.val('*');
    
    if(selectedCategory === '*' || !config.relationships[selectedCategory]) {
      // Show all tag options
      $tagOptions.show();
    } else {
      // Show only related tags
      var relatedTags = config.relationships[selectedCategory] || [];
      
      $tagOptions.each(function(){
        var $option = $(this);
        var optionValue = $option.val();
        
        if(optionValue === '*') {
          $option.show(); // Always show "All Tags"
        } else if(relatedTags.includes(optionValue)) {
          $option.show();
        } else {
          $option.hide();
        }
      });
    }
    
    // Trigger the tag filter
    $tagSelect.trigger('change');
  }
  
  // Initial run
  $(function(){ 
    initDropdown(document);
  });
  
  // Handle dynamic content
  var observer = new MutationObserver(function(muts){
    for (var i=0; i<muts.length; i++){
      var m = muts[i];
      if(m.addedNodes && m.addedNodes.length){
        $(m.addedNodes).each(function(){
          if(this.nodeType !== 1) return;
          if($(this).is('.e-filter') || $(this).find('.e-filter').length){
            initDropdown(this);
          }
        });
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  
  // Styles
  $('<style>')
    .text(`
      .e-filter .is-hidden-by-dropdown { 
        display: none !important; 
      }
      .e-filter-dropdown { 
        width: 100%;
        max-width: 200px;
        padding: 8px 12px; 
        border: 1px solid #ddd; 
        border-radius: 6px;
        background: white;
        font-size: 14px;
        cursor: pointer;
        margin-bottom: 10px;
        transition: border-color 0.2s ease;
      }
      .e-filter-dropdown:hover {
        border-color: #999;
      }
      .e-filter-dropdown:focus {
        outline: none;
        border-color: #007cba;
        box-shadow: 0 0 0 1px #007cba;
      }
      .e-filter-dropdown option {
        padding: 5px;
      }
      .e-filter-dropdown option:disabled {
        color: #999;
        background: #f5f5f5;
      }
      
      /* Responsive */
      @media (max-width: 768px) {
        .e-filter-dropdown {
          max-width: 100%;
        }
      }
    `)
    .appendTo(document.head);
    
  // Expose configuration for easy customization
  window.filterConfig = config;
  
})(jQuery);
</script>
